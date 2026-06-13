#!/usr/bin/env node
const { patchPiArabicRtl } = require('../lib/patch.cjs');

const result = patchPiArabicRtl();

if (result.errors.length > 0) {
  for (const error of result.errors) console.error(`[pi-arabic-rtl] ${error}`);
  process.exit(1);
}

if (result.dirs.length === 0) {
  console.error('[pi-arabic-rtl] Could not locate @earendil-works/pi-tui/dist. Run this with the same Node environment used by pi.');
  process.exit(1);
}

for (const dir of result.dirs) {
  console.log(`[pi-arabic-rtl] checked ${dir}`);
}
console.log(result.patched ? '[pi-arabic-rtl] patch applied. Restart pi.' : '[pi-arabic-rtl] already patched.');
