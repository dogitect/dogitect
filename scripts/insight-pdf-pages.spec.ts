// Copyright 2026 Leon Xia. MIT License.

import { PDFDocument, PDFName } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { sectionPageNumbers } from './insight-pdf-pages';

describe('sectionPageNumbers', () => {
  it('follows the printed page order when content moves or chapters share a page', async () => {
    const pdf = await PDFDocument.create();
    const cover = pdf.addPage();
    const start = pdf.addPage();
    const end = pdf.addPage();
    const ids = ['intro', 'cost', 'résumé'];
    const destinations = pdf.context.obj({});
    pdf.catalog.set(PDFName.of('Dests'), destinations);
    for (const id of ['intro', 'cost', 'r%C3%A9sum%C3%A9']) {
      const name = PDFName.of(id);
      const page = id === 'intro' ? start : end;
      destinations.set(name, pdf.context.obj([page.ref, 'XYZ', 0, 600, 0]));
      const link = pdf.context.obj({ Subtype: 'Link', Dest: name });
      cover.node.addAnnot(pdf.context.register(link));
    }
    expect(await sectionPageNumbers(await pdf.save(), ids)).toEqual([
      '02',
      '03',
      '03',
    ]);
    for (let index = 0; index < 7; index++) {
      pdf.insertPage(2);
    }
    expect(await sectionPageNumbers(await pdf.save(), ids)).toEqual([
      '02',
      '10',
      '10',
    ]);

    destinations.delete(PDFName.of('cost'));
    await expect(sectionPageNumbers(await pdf.save(), ids)).rejects.toThrow(
      'Missing PDF section page for cost'
    );
    await expect(
      sectionPageNumbers(await pdf.save(), ['other'])
    ).rejects.toThrow('Missing PDF cover link for other');
  });
});
