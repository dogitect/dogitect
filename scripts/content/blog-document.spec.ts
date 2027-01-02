// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import {
  blogImagePath,
  parseBlogMarkdown,
  postsForBuild,
} from './blog-document';
import type { BlogCard } from '../../src/shared/blog';

const SAMPLE = `---
draft: true
slug: hello-world
date: 2026-01-01
title: Hello world
description: A draft note kept off the published site.
categories:
  - Hello
---

# Hello world!

A short note.

<script>alert(1)</script>

\`\`\`figma
https://www.figma.com/slides/Qxk1CRhDC5fVuM5kHJtzeZ/Example
\`\`\`
`;

describe('legacy Figma blocks', () => {
  const original =
    'https://www.figma.com/slides/Qxk1CRhDC5fVuM5kHJtzeZ/Example';

  it.each(['file', 'design', 'slides', 'board', 'proto', 'make', 'site'])(
    'keeps a %s link without creating a frame',
    async (kind) => {
      const link = `https://figma.com/${kind}/Ab12/Example?node-id=1-2`;
      const post = await parseBlogMarkdown(
        'hello-world.md',
        SAMPLE.replace(original, link)
      );
      expect(post.blocks).toEqual([
        { type: 'html', html: '<h1>Hello world!</h1>' },
        {
          type: 'html',
          html: expect.stringContaining(
            `<a href="${link}">Example on Figma</a>`
          ),
        },
      ]);
      expect(JSON.stringify(post.blocks)).not.toMatch(/iframe|embed\.figma/);
    }
  );

  it.each([
    'http://www.figma.com/slides/Ab12/Title',
    'https://community.figma.com/file/Ab12/Title',
    'https://www.figma.com/community/file/Ab12/Title',
    'https://figma.com@invalid.example/design/Ab12',
    'https://figma.com/design/Ab12\nhttps://figma.com/design/X',
  ])('rejects a disallowed Figma source %s', async (url) => {
    await expect(
      parseBlogMarkdown('hello-world.md', SAMPLE.replace(original, url))
    ).rejects.toThrow(/Figma/);
  });
});

describe('postsForBuild', () => {
  const posts: BlogCard[] = [
    {
      slug: 'older',
      title: 'Older',
      description: 'Earlier',
      date: '2026-01-01',
      summary: 'A note.',
      categories: ['Notes'],
      cover: 'images/blog/default-cover.avif',
      draft: false,
    },
    {
      slug: 'draft-note',
      title: 'Draft',
      description: 'Hidden',
      date: '2026-03-01',
      summary: 'A note.',
      categories: ['Notes'],
      cover: 'images/blog/default-cover.avif',
      draft: true,
    },
    {
      slug: 'newer',
      title: 'Newer',
      description: 'Later',
      date: '2026-02-01',
      summary: 'A note.',
      categories: ['Notes'],
      cover: 'images/blog/default-cover.avif',
      draft: false,
    },
  ];

  it('drops drafts and sorts newest first', () => {
    expect(postsForBuild(posts, false).map((post) => post.slug)).toEqual([
      'newer',
      'older',
    ]);
  });

  it('keeps drafts when local preview asks for them', () => {
    expect(postsForBuild(posts, true).map((post) => post.slug)).toEqual([
      'draft-note',
      'newer',
      'older',
    ]);
  });
});

describe('parseBlogMarkdown', () => {
  it.each(['---oops', '----', '--- trailing'])(
    'rejects %s before a draft flag',
    async (marker) => {
      const source = SAMPLE.replace('draft: true\n', '').replace(
        '\n---\n\n#',
        '\n' + marker + '\ndraft: true\n---\n\n#'
      );
      await expect(parseBlogMarkdown('hello-world.md', source)).rejects.toThrow(
        /frontmatter/
      );
    }
  );

  it('reads CRLF headers and rejects a missing closing delimiter', async () => {
    const post = await parseBlogMarkdown(
      'hello-world.md',
      SAMPLE.replaceAll('\n', '\r\n')
    );
    expect(post.draft).toBe(true);
    await expect(
      parseBlogMarkdown('hello-world.md', SAMPLE.replace('\n---\n', '\n'))
    ).rejects.toThrow(/frontmatter/);
  });

  it('rejects duplicate draft flags', async () => {
    await expect(
      parseBlogMarkdown(
        'hello-world.md',
        SAMPLE.replace('draft: true', 'draft: true\ndraft: false')
      )
    ).rejects.toThrow(/duplicate/);
  });
  it('rejects the slug reserved for the generated Blog index', async () => {
    const source = SAMPLE.replace('slug: hello-world', 'slug: index');
    await expect(parseBlogMarkdown('index.md', source)).rejects.toThrow(
      'slug "index" is reserved'
    );
  });

  it('reads the sample draft and strips script tags', async () => {
    const post = await parseBlogMarkdown('hello-world.md', SAMPLE);
    expect(post.title).toBe('Hello world');
    expect(post.draft).toBe(true);
    expect(post.blocks[0]).toMatchObject({ type: 'html' });
    const html = post.blocks[0]?.type === 'html' ? post.blocks[0].html : '';
    expect(html).toContain('<h1>Hello world!</h1>');
    expect(JSON.stringify(post.blocks)).not.toContain('script');
    expect(post.headings).toEqual([]);
    expect(post.summary).toBe(post.description);
    expect(post.cover).toBe('images/blog/default-cover.avif');
  });

  it.each([
    ['slug: hello-world', 'slug: another-post', /filename must match/],
    ['date: 2026-01-01', 'date: 2026-02-29', /real YYYY-MM-DD/],
    ['draft: true', 'draft: "false"', /true or false/],
    ['draft: true', 'draft: false\ndraft: true', /duplicate/],
    ['categories:\n  - Hello', 'categories: Hello', /labels/],
  ])(
    'rejects invalid or ambiguous metadata %s',
    async (field, replacement, message) => {
      await expect(
        parseBlogMarkdown('hello-world.md', SAMPLE.replace(field, replacement))
      ).rejects.toThrow(message);
    }
  );

  it('rejects invalid Mermaid source during the build', async () => {
    const source = [SAMPLE, '```mermaid', 'unrecognized-diagram', '```'].join(
      '\n'
    );
    await expect(parseBlogMarkdown('hello-world.md', source)).rejects.toThrow(
      /diagram/i
    );
  });

  it('keeps AVIFs and static diagrams separate from sanitised prose', async () => {
    const source = [
      SAMPLE,
      '![A sketch](/images/blog/hello-world/sketch.avif)',
      '',
      '```mermaid System overview',
      'flowchart TD',
      'Request --> Worker',
      '```',
      '',
      '[Unsafe](javascript:alert(1))',
      '',
      '<iframe src="https://example.org"></iframe>',
    ].join('\n');
    const post = await parseBlogMarkdown('hello-world.md', source);
    expect(post.imagePaths).toEqual([
      'images/blog/default-cover.avif',
      'images/blog/hello-world/sketch.avif',
    ]);
    expect(post.blocks[2]).toEqual({
      type: 'image',
      path: 'images/blog/hello-world/sketch.avif',
      alt: 'A sketch',
    });
    expect(post.blocks[3]).toMatchObject({
      type: 'mermaid',
      alt: 'System overview',
    });
    expect(post.diagrams.get(3)).toContain('<svg');
    expect(post.diagrams.get(3)).not.toMatch(/<(script|foreignObject)\b/i);
    expect(JSON.stringify(post.blocks)).not.toMatch(
      /javascript:|<iframe|<svg|<img/
    );
  });
});

describe('markdown compatibility', () => {
  it('keeps section IDs unique across images, diagrams and repeated headings', async () => {
    const source = [
      SAMPLE.replace('categories:', 'summary: Short note.\ncategories:'),
      '## A *test*[^note]',
      '',
      '![A sketch](images/blog/hello-world/sketch.avif)',
      '',
      '### A `test`',
      '',
      '```mermaid',
      'flowchart TD',
      'Request --> Worker',
      '```',
      '',
      '## A test',
      '#### Omitted',
      '',
      '[^note]: A footnote.',
    ].join('\n');
    const post = await parseBlogMarkdown('hello-world.md', source);
    expect(post.summary).toBe('Short note.');
    expect(post.description).toBe('A draft note kept off the published site.');
    expect(post.headings).toEqual([
      { title: 'A test', level: 2, id: 'user-content-section-a-test' },
      { title: 'A test', level: 3, id: 'user-content-section-a-test-2' },
      { title: 'A test', level: 2, id: 'user-content-section-a-test-3' },
    ]);
    const html = post.blocks
      .map((block) => (block.type === 'html' ? block.html : ''))
      .join('');
    for (const { id, level } of post.headings) {
      expect(html).toContain(`<h${level} id="${id}">`);
    }
    expect(html).toContain('id="user-content-fn-note"');
  });

  it('resolves reference links and footnotes across a standalone image', async () => {
    const source = [
      SAMPLE,
      '[Contact][contact] for details.[^note]',
      '',
      '![A sketch](images/blog/hello-world/sketch.avif)',
      '',
      '[contact]: /contact',
      '[^note]: More information.',
    ].join('\n');
    const { blocks } = await parseBlogMarkdown('hello-world.md', source);
    expect(blocks).toEqual([
      { type: 'html', html: '<h1>Hello world!</h1>' },
      {
        type: 'html',
        html: expect.stringContaining('<a href="/contact">Contact</a>'),
      },
      expect.objectContaining({ type: 'image', alt: 'A sketch' }),
      {
        type: 'html',
        html: expect.stringContaining('id="user-content-fn-note"'),
      },
    ]);
    expect(blocks[3]).toMatchObject({
      html: expect.stringContaining('More information.'),
    });
  });

  it('keeps GitHub markdown and drops a script tag', async () => {
    const source = `---
slug: markdown-marks
date: 2026-04-01
title: Marks
description: A compatibility sample.
categories:
  - Notes
---

# Marks

**Bold** and ~~gone~~.[^note]

| Name | Count |
| --- | ---: |
| Cards | 4 |

- [x] Done
- [ ] Left

\`\`\`ts
const value = 1;
\`\`\`

<script>alert(1)</script>

[^note]: A footnote.
`;
    const post = await parseBlogMarkdown('markdown-marks.md', source);
    const html = post.blocks
      .filter((block) => block.type === 'html')
      .map((block) => (block.type === 'html' ? block.html : ''))
      .join('\n');

    expect(html).toContain('<strong>Bold</strong>');
    expect(html).toContain('<del>gone</del>');
    expect(html).toContain('<table>');
    expect(html).toContain('<th align="right">Count</th>');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('checked');
    expect(html).toContain('<pre><code class="language-ts">');
    expect(html).toContain('href="#user-content-fn-note"');
    expect(html).toContain('id="user-content-fn-note"');
    expect(html).toContain('href="#user-content-fnref-note"');
    expect(html).toContain('id="user-content-fnref-note"');
    expect(html).not.toContain('script');
  });
});

describe('blogImagePath', () => {
  it('accepts an avif beside the post', () => {
    expect(
      blogImagePath('hello-world', 'images/blog/hello-world/cover.avif')
    ).toBe('images/blog/hello-world/cover.avif');
  });

  it.each([
    'images/blog/another-post/cover.avif',
    'images/blog/hello-world/../secret.avif',
    'images/blog/hello-world/%2e%2e%2fsecret.avif',
    'images/blog/hello-world/cover.svg',
    'https://example.org/picture.avif',
  ])('rejects an invalid or cross-post path %s', (path) => {
    expect(() => blogImagePath('hello-world', path)).toThrow(/Image must be/);
  });

  it('rejects a path outside the post directory', () => {
    expect(() =>
      blogImagePath('hello-world', 'images/projects/other.avif')
    ).toThrow(/Image must be/);
  });
});
