import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { startSession } from '@/lib/auth';
import { validateUser, duplicateError, newUserDoc, publicUser, normEmail, normMobile } from '@/lib/users';

// Public sign-up. The role is always "customer", whatever the request says.
export const POST = route(async (request) => {
  const b = await readJson(request);
  const error = validateUser(b);
  if (error) return fail(error);
  const db = await getDb();
  const dup = await duplicateError(db, { email: normEmail(b.email), mobile: normMobile(b.mobile) });
  if (dup) return fail(dup, 409);
  const doc = { ...(await newUserDoc({ ...b, role: 'customer' })), lastLoginAt: new Date() }; // registering also signs the user in
  let inserted;
  try { inserted = await db.collection('users').insertOne(doc); } catch (e) {
    if (e?.code === 11000) return fail('This email or mobile number is already registered.', 409);
    throw e;
  }
  await startSession(inserted.insertedId);
  return ok({ user: publicUser({ ...doc, _id: inserted.insertedId }), next: '/dashboard' }, 201);
}, { auth: false });