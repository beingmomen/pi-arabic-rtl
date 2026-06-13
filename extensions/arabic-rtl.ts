import { patchPiArabicRtl } from '../lib/patch.cjs';

export default function () {
  const result = patchPiArabicRtl();

  if (result.errors.length > 0) {
    console.warn(`[pi-arabic-rtl] ${result.errors.join('; ')}`);
    return;
  }

  if (result.patched) {
    console.warn('[pi-arabic-rtl] Arabic/RTL patch applied. Restart pi to use it in this session.');
  }
}
