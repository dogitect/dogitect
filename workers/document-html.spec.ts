// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import { applyStyleNonce } from './document-html';

describe('applyStyleNonce', () => {
  it('stamps a nonce onto style tags that do not have one', () => {
    const html =
      '<head><style>.a{color:red}</style><style nonce="keep">.b{}</style></head>';
    const next = applyStyleNonce(html, 'abc');

    expect(next).toContain('<style nonce="abc">.a{color:red}</style>');
    expect(next).toContain('<style nonce="keep">');
    expect(next).not.toContain('<script');
  });

  it('leaves ordinary stylesheet links and scripts untouched', () => {
    const html =
      '<link rel="stylesheet" href="styles.css"><script>unchanged()</script>';

    expect(applyStyleNonce(html, 'abc')).toBe(html);
  });
});
