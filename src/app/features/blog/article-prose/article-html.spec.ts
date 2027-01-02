// Copyright 2027 Leon Xia. MIT License.

import { expect, it } from 'vitest';
import { createArticleSanitizer } from './article-html';

it('keeps generated section IDs and table alignment without admitting shell IDs or unsafe URLs', () => {
  const sanitizer = createArticleSanitizer(() => '/blog/notes?view=all');
  const html = sanitizer.sanitize(
    '<h2 id="user-content-section-figures">Figures</h2><a href="#user-content-section-figures">Read</a>' +
      '<table><tr><td align="right">2</td></tr></table>' +
      '<a id="main" href="javascript:alert(1)">Invalid</a>'
  );
  expect(html).toContain('id="user-content-section-figures"');
  expect(html).toContain(
    'href="/blog/notes?view=all#user-content-section-figures"'
  );
  expect(html).toContain('align="right"');
  expect(html).not.toMatch(/id="main"|javascript:/);
});
