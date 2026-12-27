import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { validateUser, duplicateError, newUserDoc, publicUser, normEmail, normMobile } from '@/lib/users';

// Super admin only: list every user
export const GET = route(async () => {
  const list = await (await getDb()).collection('users').find({}).sort({ createdAt: -1 }).limit(1000).toArray();
  return ok({ users: list.map(publicUser) });
}, { admin: true });

// Super admin only: create a user by hand (customer or super admin)
export const POST = route(async (request, { session }) => {
  const b = await readJson(request);
  const error = validateUser(b);
  if (error) return fail(error);
  const db = await getDb();
  const dup = await duplicateError(db, { email: normEmail(b.email), mobile: normMobile(b.mobile) });
  if (dup) return fail(dup, 409);
  const doc = await newUserDoc({ ...b, role: b.role === 'admin' ? 'admin' : 'customer', createdBy: session.user.id });
  let inserted;
  try { inserted = await db.collection('users').insertOne(doc); } catch (e) {
    if (e?.code === 11000) return fail('This email or mobile number is already registered.', 409);
    throw e;
  }
  return ok({ user: publicUser({ ...doc, _id: inserted.insertedId }) }, 201);
}, { admin: true });