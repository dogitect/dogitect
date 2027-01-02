// Copyright 2026 Leon Xia. MIT License.

import createDOMPurify, { type DOMPurify } from 'dompurify';

/** Sanitizes fetched article HTML before it enters Angular's trusted HTML boundary. */
export function createArticleSanitizer(articlePath: () => string): DOMPurify {
  const sanitizer = createDOMPurify();
  if (!sanitizer.isSupported) {
    return sanitizer;
  }
  sanitizer.setConfig({
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      'form',
      'iframe',
      'img',
      'audio',
      'video',
      'style',
      'button',
      'select',
      'textarea',
    ],
    FORBID_ATTR: [
      'style',
      'name',
      'form',
      'contenteditable',
      'autofocus',
      'src',
      'srcset',
      'ping',
    ],
    ALLOW_DATA_ATTR: false,
    ADD_ATTR: [
      'data-footnotes',
      'data-footnote-ref',
      'data-footnote-backref',
      'data-footnote-backref-idx',
    ],
  });

  sanitizer.addHook('uponSanitizeAttribute', (_node, data) => {
    // Markdown generates its own fragment IDs. Keep them out of the shell's ID namespace.
    if (
      data.attrName === 'id' &&
      data.attrValue !== 'footnote-label' &&
      !data.attrValue.startsWith('user-content-')
    ) {
      data.keepAttr = false;
    }
    // Qualify section and GFM fragments so the application's <base href="/"> does not
    // resolve them against the homepage.
    if (
      data.attrName === 'href' &&
      /^#user-content-(?:section|fn(?:ref)?)-/.test(data.attrValue)
    ) {
      data.attrValue = `${articlePath()}${data.attrValue}`;
    }
  });
  sanitizer.addHook('afterSanitizeAttributes', (node) => {
    // GFM task markers are display-only controls.
    if (node.tagName === 'INPUT') {
      node.setAttribute('type', 'checkbox');
      node.setAttribute('disabled', '');
    }
  });
  return sanitizer;
}
