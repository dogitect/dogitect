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
    '/missing.html',
    '/blog/index',
    '/blog/post.json',
    '/blog/post/more',
    '/insights',
    '/insights/',
    '/insights/ai-work-agent',
    '/insights/ai-customer-service/',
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

  it('uses the published cover in social tags and article schema with logical dimensions', async () => {
    const post = {
      slug: 'hello-world',
      title: 'Hello world',
      description: 'A note.',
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
