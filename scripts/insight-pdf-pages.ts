// Copyright 2026 Leon Xia. MIT License.

import { PDFArray, PDFDict, PDFDocument, PDFName } from 'pdf-lib';

/** Resolve Chrome's named link destinations in physical page order, including the cover. */
export async function sectionPageNumbers(
  bytes: Uint8Array,
  ids: readonly string[]
): Promise<string[]> {
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const destinations = pdf.catalog.lookup(PDFName.of('Dests'), PDFDict);
  const pages = new Map(
    pdf.getPages().map((page, index) => [page.ref.toString(), index + 1])
  );
  const coverLinks = new Set(
    pdf
      .getPage(0)
      .node.Annots()
      ?.asArray()
      .map((ref) => pdf.context.lookup(ref, PDFDict).get(PDFName.of('Dest')))
  );
  return ids.map((id) => {
    // Chrome uses the URL-encoded fragment as the PDF destination name.
    const name = PDFName.of(encodeURIComponent(id));
    if (!coverLinks.has(name)) {
      throw new Error('Missing PDF cover link for ' + id);
    }
    const target = destinations.lookupMaybe(name, PDFArray)?.get(0);
    const number = target && pages.get(target.toString());
    if (!number) {
      throw new Error('Missing PDF section page for ' + id);
    }
    return String(number).padStart(2, '0');
  });
}
