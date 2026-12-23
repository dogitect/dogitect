// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Gives inline styles in the static HTML shell a CSP nonce.
 */

const STYLE_OPEN = /<style\b(?![^>]*\bnonce=)/gi;

/** Stamps `nonce` onto inline styles from the static HTML shell. */
export function applyStyleNonce(html: string, nonce: string): string {
  return html.replace(STYLE_OPEN, `<style nonce="${nonce}"`);
}
