// Copyright 2026 Leon Xia. MIT License.

import { analyzeMetafile } from 'esbuild';

const statsPath = '.angular/analysis/browser-stats.json';
const report = await analyzeMetafile(await Bun.file(statsPath).text());
console.log(report);
