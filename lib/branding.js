// Website logo, favicon and share image, chosen by the super admin. Stored in the `settings` collection (one document
// with the id "branding"). Only PNG and JPEG are accepted; the browser converts anything else (SVG, WebP) before upload.
import { cache } from 'react';
import { getDb } from './db';

export const SLOTS = {
  logo: { label: 'Logo', max: 1024 * 1024 },
  favicon: { label: 'Favicon', max: 512 * 1024 },
  share: { label: 'Share image', max: 2 * 1024 * 1024 },
};

// Look at the first bytes, not the file name, to know what the file really is
export function sniffType(b) {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  return null;
}

export const toBuffer = (data) => (Buffer.isBuffer(data) ? data : Buffer.from(data.buffer.subarray(0, data.length())));

// Which images were changed, and when (the time is used to refresh browser caches). null = still the default.
export const getBranding = cache(async () => {
  try {
    const doc = await (await getDb()).collection('settings').findOne({ _id: 'branding' }, { projection: { 'logo.updatedAt': 1, 'favicon.updatedAt': 1, 'share.updatedAt': 1 } });
    const v = (s) => (doc?.[s]?.updatedAt ? new Date(doc[s].updatedAt).getTime() : null);
    return { logo: v('logo'), favicon: v('favicon'), share: v('share') };
  } catch (e) {
    return { logo: null, favicon: null, share: null };
  }
});