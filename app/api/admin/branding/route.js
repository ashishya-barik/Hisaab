import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { SLOTS, sniffType } from '@/lib/branding';

// Super admin only: replace the logo, favicon or share image
export const POST = route(async (request) => {
  let form;
  try { form = await request.formData(); } catch (e) { return fail('Choose an image file.'); }
  const slot = String(form.get('slot') ?? '');
  const file = form.get('file');
  if (!Object.hasOwn(SLOTS, slot)) return fail('Unknown image.');
  if (!file || typeof file === 'string' || !file.size) return fail('Choose an image file.');
  if (file.size > SLOTS[slot].max) return fail(`That image is too large. The limit for the ${SLOTS[slot].label.toLowerCase()} is ${Math.round(SLOTS[slot].max / 1024)} KB.`);
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniffType(bytes);
  if (!type) return fail('Use a PNG or JPG image.');
  const updatedAt = new Date();
  await (await getDb()).collection('settings').updateOne({ _id: 'branding' }, { $set: { [slot]: { data: bytes, type, updatedAt } } }, { upsert: true });
  return ok({ version: updatedAt.getTime() });
}, { admin: true });

// Super admin only: go back to the default
export const DELETE = route(async (request) => {
  const { slot } = await readJson(request);
  if (!Object.hasOwn(SLOTS, slot)) return fail('Unknown image.');
  await (await getDb()).collection('settings').updateOne({ _id: 'branding' }, { $unset: { [slot]: '' } });
  return ok({});
}, { admin: true });