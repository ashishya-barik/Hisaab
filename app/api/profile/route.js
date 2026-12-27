import { ObjectId } from 'mongodb';
import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { validateUser, duplicateError, publicUser, normEmail, normMobile } from '@/lib/users';

const IMAGE = /^data:image\/(png|jpe?g|webp|gif);base64,/;

// The signed-in user edits their own profile
export const PATCH = route(async (request, { session }) => {
  const b = await readJson(request);
  const me = session.user;
  const merged = { name: me.name, email: me.email, mobile: me.mobile, ...b };
  const error = validateUser(merged, { password: 'none' });
  if (error) return fail(error);

  const db = await getDb();
  const email = normEmail(merged.email);
  const mobile = normMobile(merged.mobile);
  const dup = await duplicateError(db, { email, mobile }, me.id);
  if (dup) return fail(dup, 409);

  const set = { name: String(merged.name).trim(), email, updatedAt: new Date() };
  const unset = {};
  if (mobile) set.mobile = mobile; else unset.mobile = '';
  if ('photo' in b) {
    if (!b.photo) unset.photo = '';
    else if (typeof b.photo === 'string' && IMAGE.test(b.photo) && b.photo.length <= 400000) set.photo = b.photo;
    else return fail('Choose a valid image (PNG, JPG, WebP or GIF) under 300 KB.');
  }
  const users = db.collection('users');
  await users.updateOne({ _id: new ObjectId(me.id) }, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) });
  return ok({ user: publicUser(await users.findOne({ _id: new ObjectId(me.id) })) });
});