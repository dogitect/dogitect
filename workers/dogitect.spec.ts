// Copyright 2026 Leon Xia. MIT License.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import worker from './dogitect';

describe('Worker contact submission', () => {
  const url = 'https://dogitect.com/api/contact';
  const origin = 'https://dogitect.com';
  const submission = {
    fullName: 'Example Visitor',
    email: 'visitor@example.com',
    projectInfo: 'Project details\nWith a second line.',
  };

  const env = {
    ASSETS: { fetch: vi.fn(async () => new Response('SPA shell')) },
    CONTACT_EMAIL: { send: vi.fn(async () => ({ messageId: 'contact-1' })) },
    CONTACT_IP_LIMIT: { limit: vi.fn(async () => ({ success: true })) },
    CONTACT_SEND_LIMIT: { limit: vi.fn(async () => ({ success: true })) },
  };

  beforeEach(() => {
    env.ASSETS.fetch.mockReset();
    env.CONTACT_EMAIL.send.mockReset();
    env.CONTACT_IP_LIMIT.limit.mockReset();
    env.CONTACT_SEND_LIMIT.limit.mockReset();
  });

  function post(
    body = JSON.stringify(submission),
    extraHeaders: Record<string, string> = {}
  ): Request {
    return new Request(url, {
      method: 'POST',
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '203.0.113.2',
        ...extraHeaders,
      },
      body,
    });
  }

  it('delivers plain text to the fixed mailbox through the native binding', async () => {
    const response = await worker.fetch(post(), env);

    expect(response.status).toBe(204);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(env.ASSETS.fetch).not.toHaveBeenCalled();
    expect(env.CONTACT_IP_LIMIT.limit).toHaveBeenCalledWith({
      key: '203.0.113.2',
    });
    expect(env.CONTACT_EMAIL.send).toHaveBeenCalledExactlyOnceWith({
      from: { email: 'contact@mail.dogitect.com', name: 'DOGITECT Contact' },
      to: 'leonxia@dogitect.com',
      replyTo: submission.email,
      subject: 'New contact message from Example Visitor(visitor@example.com)',
      text: `Name: ${submission.fullName}\nEmail: ${submission.email}\n\n${submission.projectInfo}`,
    });
  });

  it.each([
    ['non-POST', () => new Request(url), 405],
    [
      'cross-origin browser request',
      () => post(undefined, { Origin: 'https://example.com' }),
      403,
    ],
    [
      'cross-site fetch metadata',
      () => post(undefined, { 'Sec-Fetch-Site': 'cross-site' }),
      403,
    ],
    [
      'non-JSON media type',
      () => post(undefined, { 'Content-Type': 'text/plain' }),
      415,
    ],
    [
      'body exceeding the byte limit',
      () => post('x'.repeat(16 * 1024 + 1)),
      413,
    ],
    ['malformed JSON', () => post('{'), 400],
    [
      'injected reply header',
      () =>
        post(
          JSON.stringify({
            ...submission,
            email: 'reply@example.com\r\nBcc: another@example.com',
          })
        ),
      400,
    ],
    [
      'injected subject header',
      () =>
        post(
          JSON.stringify({
            ...submission,
            fullName: 'Example Visitor\r\nBcc: another@example.com',
          })
        ),
      400,
    ],
    [
      'caller-defined recipient',
      () => post(JSON.stringify({ ...submission, to: 'another@example.com' })),
      400,
    ],
    [
      'empty message',
      () => post(JSON.stringify({ ...submission, projectInfo: '  ' })),
      400,
    ],
  ])('rejects %s before sending', async (_label, request, status) => {
    expect((await worker.fetch(request(), env)).status).toBe(status);
    expect(env.CONTACT_EMAIL.send).not.toHaveBeenCalled();
    expect(env.ASSETS.fetch).not.toHaveBeenCalled();
  });

  it.each(['CONTACT_IP_LIMIT', 'CONTACT_SEND_LIMIT'] as const)(
    'honors %s before sending',
    async (binding) => {
      env[binding].limit.mockResolvedValueOnce({ success: false });
      const response = await worker.fetch(post(), env);
      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('60');
      expect(env.CONTACT_EMAIL.send).not.toHaveBeenCalled();
    }
  );

  it('keeps email service errors and message contents out of responses and logs', async () => {
    const log = vi.spyOn(console, 'error').mockReturnValue(undefined);
    env.CONTACT_EMAIL.send.mockRejectedValueOnce(new Error(submission.email));
    try {
      const response = await worker.fetch(post(), env);
      expect(response.status).toBe(503);
      expect(await response.text()).toBe('');
      expect(log).toHaveBeenCalledExactlyOnceWith('Contact submission failed');
    } finally {
      log.mockRestore();
    }
  });
});

describe('Worker document routing', () => {
  it.each([
    'https://www.dogitect.com/about',
    'https://dogitect.com/about/',
    'https://www.dogitect.com/about/?ref=nav',
  ])('serves %s directly with canonical metadata', async (url) => {
    const response = await worker.fetch(new Request(url), {
      ASSETS: {
        fetch: async () =>
          new Response(
            '<title>Home</title><link rel="canonical" href="https://dogitect.com/" /><script type="application/json" id="site-data">{"images":{},"sizes":{}}</script><app-root></app-root>',
            {
              headers: { 'content-type': 'text/html' },
            }
          ),
      },
    });
    expect(response.status).toBe(200);
    expect(response.headers.has('Location')).toBe(false);
    expect(await response.text()).toContain(
      'href="https://dogitect.com/about"'
    );
  });

  it.each(['/', '/about', '/blog', '/blog/hello-world', '/missing'])(
    'rejects malformed or empty site data before serving %s',
    async (path) => {
      const log = vi.spyOn(console, 'error').mockReturnValue(undefined);
      try {
        for (const raw of [
          '',
          '{}',
          '{',
          '{"images":{},"sizes":{"cover":{"width":10,"height":5,"path":42}}}',
        ]) {
          const fetch = vi.fn(
            async () =>
              new Response(
                '<script type="application/json" id="site-data">' +
                  raw +
                  '</script>',
                { headers: { 'content-type': 'text/html' } }
              )
          );
          const response = await worker.fetch(
            new Request('https://dogitect.com' + path),
            { ASSETS: { fetch } }
          );
          expect(fetch).toHaveBeenCalledTimes(1);
          expect(response.status).toBe(503);
          expect(response.headers.get('retry-after')).toBe('60');
          expect(await response.text()).not.toContain('site-data');
        }
      } finally {
        log.mockRestore();
      }
    }
  );

  it.each(['/', '/about'])(
    'allows a shell without embedded data on %s',
    async (path) => {
      const response = await worker.fetch(
        new Request('https://dogitect.com' + path),
        {
          ASSETS: {
            fetch: async () =>
              new Response(
                '<head><title>Home</title></head><app-root></app-root>',
                {
                  headers: { 'content-type': 'text/html' },
                }
              ),
          },
        }
      );
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('<app-root');
    }
  );

  it.each([
    '/projects/etra',
    '/projects/arcus/',
    '/projects/krios?ref=catalogue',
    '/projects/serio',
    '/projects/pinax',
    '/projects/rune',
    '/insights',
    '/insights/',
    '/insights/ai-customer-service/',
    '/insights/ai-native-cloud',
    '/insights/ai-employees',
    '/services',
  ])('serves the public catalogue at %s', async (path) => {
    const response = await worker.fetch(
      new Request('https://dogitect.com' + path),
      {
        ASSETS: {
          fetch: async () =>
            new Response(
              '<head><title>Home</title><link rel="canonical" href=""></head><app-root></app-root>',
              {
                headers: { 'content-type': 'text/html' },
              }
            ),
        },
      }
    );
    const html = await response.text();
    expect(response.status).toBe(200);
    const canonical = path.split('?')[0].replace(/\/$/, '');
    expect(html).toContain(
      'rel="canonical" href="https://dogitect.com' + canonical + '"'
    );
    expect(html).toContain('name="robots" content="index, follow');
    expect(html).not.toContain('<title>Home</title>');
  });

  it.each([
    '/missing.html',
    '/blog/index',
    '/blog/post.json',
    '/blog/post/more',
    '/projects/missing',
    '/projects/arcus/more',
    '/insights/ai-work-agent',
    '/insights/ai-customer-service/more',
    '/insights/google-cloud-compute-platform?ref=nav',
    '/insights/hello-world',
    '/insights/unknown.json',
    '/content/insights/index.json',
    '/content/insights/ai-work-agent/article.json',
    '/solutions/unknown.html',
    '/solutions',
    '/solutions/',
    '/solutions/ai-work-agent',
    '/solutions/ai-customer-service/',
    '/solutions/google-cloud-compute-platform?ref=nav',
    '/api/reader/start?article=ai-work-agent',
    '/api/insights/ai-work-agent',
  ])('returns a 404 for the SPA document at %s', async (path) => {
    const fetch = vi.fn(
      async () =>
        new Response('<head><title>Home</title></head><app-root></app-root>', {
          headers: { 'content-type': 'text/html' },
        })
    );
    const response = await worker.fetch(
      new Request(`https://dogitect.com${path}`),
      { ASSETS: { fetch } }
    );

    expect(response.status).toBe(404);
    expect(response.headers.has('Location')).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
    const html = await response.text();
    expect(html).toContain('<title>404 | DOGITECT</title>');
    expect(html).toContain('name="robots" content="noindex, nofollow"');
  });

  it('keeps a draft out of the Blog list and returns a noindex 404 for its URL', async () => {
    const draft = {
      slug: 'unpublished',
      title: 'Private title',
      description: 'Private copy',
      summary: 'Private summary.',
      date: '2026-12-01',
      categories: ['Notes'],
      draft: true,
      cover: 'images/blog/default-cover.avif',
    };
    const env = {
      ASSETS: {
        fetch: async (request: Request | URL) =>
          request instanceof URL
            ? Response.json([draft])
            : new Response(
                '<head><title>Home</title></head><app-root></app-root>',
                {
                  headers: { 'content-type': 'text/html' },
                }
              ),
      },
    };
    const list = await worker.fetch(
      new Request('https://dogitect.com/blog'),
      env
    );
    expect(list.status).toBe(200);
    expect(await list.text()).not.toContain(draft.title);
    const detail = await worker.fetch(
      new Request('https://dogitect.com/blog/unpublished'),
      env
    );
    expect(detail.status).toBe(404);
    const html = await detail.text();
    expect(html).toContain('noindex, nofollow');
    expect(html).not.toContain(draft.description);
  });

  it.each([
    { slug: 'other', draft: false, text: 'Wrong post' },
    { slug: 'hello-world', draft: true, text: 'Unpublished' },
    { slug: 'hello-world', draft: false, text: '</noscript><p>Invalid</p>' },
  ])(
    'rejects inconsistent article data in a static reading response ($text)',
    async ({ slug, draft, text }) => {
      const post = {
        slug: 'hello-world',
        title: 'Hello world',
        description: 'A note.',
        summary: 'Brief.',
        date: '2026-12-01',
        categories: ['Notes'],
        draft: false,
        cover: 'images/blog/default-cover.avif',
      };
      const log = vi.spyOn(console, 'error').mockReturnValue(undefined);
      try {
        const response = await worker.fetch(
          new Request('https://dogitect.com/blog/hello-world'),
          {
            ASSETS: {
              fetch: async (request: Request | URL) => {
                if (request instanceof Request) {
                  return new Response(
                    '<head><title>Home</title></head><noscript id="directory"></noscript><app-root></app-root>',
                    { headers: { 'content-type': 'text/html' } }
                  );
                }
                return request.pathname.endsWith('/index.json')
                  ? Response.json([post])
                  : Response.json({
                      ...post,
                      slug,
                      draft,
                      headings: [],
                      blocks: [{ type: 'html', html: text }],
                    });
              },
            },
          }
        );
        expect(response.status).toBe(503);
        expect(response.headers.get('Retry-After')).toBeTruthy();
        expect(await response.text()).not.toContain(text);
      } finally {
        log.mockRestore();
      }
    }
  );

  it('keeps section and footnote links on the requested reading URL without scripts', async () => {
    const post = {
      slug: 'published',
      title: 'Title',
      description: 'A note.',
      summary: 'Brief.',
      date: '2026-12-01',
      categories: ['Notes'],
      draft: false,
      cover: 'images/blog/default-cover.avif',
    };
    const article = {
      ...post,
      headings: [
        { id: 'user-content-section-news', title: 'News & updates', level: 2 },
      ],
      blocks: [
        { type: 'html', html: '<h1>Title!</h1>' },
        {
          type: 'html',
          html: '<h2 id="user-content-section-news">News &amp; updates</h2><a href="#user-content-fn-note">1</a>',
        },
      ],
    };
    const env = {
      ASSETS: {
        fetch: async (req: Request | URL) =>
          req instanceof Request
            ? new Response(
                '<head><title>Home</title></head><noscript id="directory"></noscript><app-root></app-root>',
                { headers: { 'content-type': 'text/html' } }
              )
            : Response.json(
                req.pathname.endsWith('/index.json') ? [post] : article
              ),
      },
    };
    const response = await worker.fetch(
      new Request('https://dogitect.com/blog/published?x=1&y=2'),
      env
    );
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html).toContain('<h1>Title!</h1><p>Leon Xia · Notes');
    expect(html).toContain(
      'href="/blog/published?x=1&amp;y=2#user-content-section-news">News &amp; updates</a>'
    );
    expect(html).toContain(
      'href="/blog/published?x=1&amp;y=2#user-content-fn-note"'
    );
  });

  it('uses the published cover in social tags and article schema with logical dimensions', async () => {
    const post = {
      slug: 'hello-world',
      title: 'Hello world',
      description: 'A note.',
      summary: 'Brief.',
      date: '2026-12-01',
      categories: ['Notes'],
      cover: 'images/blog/hello-world/cover.avif',
      draft: false,
    };
    const path = 'images/blog/hello-world/cover-123.avif';
    const origin = 'https://assets.dogitect.com/';
    const data = {
      images: {},
      sizes: { [origin + post.cover]: { width: 800, height: 600, path } },
    };
    const response = await worker.fetch(
      new Request('https://dogitect.com/blog/hello-world'),
      {
        ASSETS: {
          fetch: async (request: Request | URL) =>
            request instanceof URL
              ? Response.json([post])
              : new Response(
                  '<head><title>Home</title><script type="application/json" id="site-data">' +
                    JSON.stringify(data) +
                    '</script></head>',
                  { headers: { 'content-type': 'text/html' } }
                ),
        },
      }
    );
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain(
      'property="og:image" content="' + origin + path + '"'
    );
    expect(html).toContain(
      'name="twitter:image" content="' + origin + path + '"'
    );
    expect(html).toContain('property="og:image:width" content="800"');
    expect(html).toContain('property="og:image:height" content="600"');
    expect(html).toContain('"image": "' + origin + path + '"');
  });

  it('returns a retryable 503 on Blog index failure and checks the index before issuing a 404', async () => {
    const entries = [
      {
        slug: 'hello-world',
        title: 'Example',
        description: 'Example page',
        summary: 'Example.',
        date: '2026-01-01',
        cover: 'images/blog/default-cover.avif',
        categories: ['Notes'],
        draft: false,
      },
    ];
    const fetchIndex = vi
      .fn<() => Promise<Response>>()
      .mockRejectedValueOnce(new Error('Asset unavailable'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response('invalid JSON'))
      .mockResolvedValueOnce(Response.json([null]))
      .mockImplementation(async () => Response.json(entries));
    const env = {
      ASSETS: {
        fetch: (request: Request | URL) =>
          (request instanceof URL ? request : new URL(request.url)).pathname ===
          '/content/blog/index.json'
            ? fetchIndex()
            : Promise.resolve(
                new Response(
                  '<head><title>Home</title></head><app-root></app-root>',
                  {
                    headers: { 'content-type': 'text/html' },
                  }
                )
              ),
      },
    };
    const request = new Request('https://dogitect.com/blog/hello-world');

    const log = vi.spyOn(console, 'error').mockReturnValue(undefined);
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        const failed = await worker.fetch(request, env);
        expect(failed.status).toBe(503);
        expect(failed.headers.get('retry-after')).toBeTruthy();
        expect(await failed.text()).not.toContain('noindex');
      }
      const post = await worker.fetch(request, env);
      expect(post.status).toBe(200);
      expect(post.headers.has('Location')).toBe(false);
      const html = await post.text();
      expect(html).toContain('"@type": "BlogPosting"');
      expect(html).toContain('https://dogitect.com/blog/hello-world');
      expect(html).toContain(
        'https://assets.dogitect.com/images/blog/default-cover.avif'
      );
      const missing = new Request('https://dogitect.com/blog/other');
      expect((await worker.fetch(missing, env)).status).toBe(404);
      expect(fetchIndex).toHaveBeenCalledTimes(6);
    } finally {
      log.mockRestore();
    }
  });
});

describe('Cabin routes', () => {
  it('handles the weather API before looking for an asset', async () => {
    const fetch = vi.fn(async () => new Response('unexpected'));
    const response = await worker.fetch(
      new Request('https://dogitect.com/api/weather', { method: 'HEAD' }),
      { ASSETS: { fetch } }
    );
    expect(fetch).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/json');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it.each([
    ['2027-02-28T15:59Z', 'winter-night'],
    ['2027-02-28T16:00Z', 'spring-night'],
    ['2027-06-01T00:00Z', 'summer-am'],
    ['2027-10-31T11:30Z', 'autumn-night'],
  ])(
    'preloads the matching Hong Kong light and season only at the root on %s',
    async (stamp, file) => {
      vi.useFakeTimers({ now: Date.parse(stamp) });
      try {
        for (const path of ['/?season=unknown', '/projects', '/about']) {
          const response = await worker.fetch(
            new Request('https://dogitect.com' + path),
            {
              ASSETS: {
                fetch: async () =>
                  new Response(
                    '<head><title></title><meta name="viewport"><style id="cabin-opening"></style><link rel="stylesheet" href="styles-test.css"></head><body><app-root></app-root></body>',
                    {
                      headers: { 'Content-Type': 'text/html' },
                    }
                  ),
              },
            }
          );
          const html = await response.text();
          const policy = response.headers.get('content-security-policy') ?? '';
          const nonce = policy.match(/style-src 'self' 'nonce-([^']+)'/)?.[1];
          expect(nonce).toBeTruthy();
          expect(response.headers.get('cache-control')).toBe('no-store');
          if (path.startsWith('/?')) {
            const base = '/opening/' + file;
            expect(html).toContain(
              base + '.webp" media="not all and (max-aspect-ratio: 111/100)"'
            );
            expect(html).toContain(
              base + '-portrait.webp" media="(max-aspect-ratio: 111/100)"'
            );
            expect(html).toContain('srcset="' + base + '-portrait.webp"');
            expect(html).toContain('src="' + base + '.webp"');
            expect(html).toContain('data-instant="' + Date.parse(stamp) + '"');
            expect(html.match(/as="image"/g)).toHaveLength(2);
            expect(html.match(/data:image\/webp;base64,UklG/g)).toHaveLength(2);
            expect(html).toContain(
              '<style nonce="' + nonce + '" id="cabin-opening">'
            );
            expect(policy).toContain("img-src 'self' data: ");
            expect(html.indexOf('name="viewport"')).toBeLessThan(
              html.indexOf('as="image"')
            );
            expect(html.indexOf('id="hero-lcp"')).toBeLessThan(
              html.indexOf('rel="stylesheet"')
            );
          } else {
            expect(policy).not.toContain('data:');
            expect(html).not.toMatch(
              /as="image"|hero-lcp|cabin-opening|\/opening\/|data:image/
            );
            expect(html.split('</head>')[0]).toContain(
              '<link rel="stylesheet" href="styles-test.css">'
            );
          }
        }
      } finally {
        vi.useRealTimers();
      }
    }
  );
});
