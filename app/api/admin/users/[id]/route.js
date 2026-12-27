import { ObjectId } from 'mongodb';
import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { validateUser, duplicateError, hashPassword, publicUser, normEmail, normMobile } from '@/lib/users';

// Super admin only: edit details, change role, enable or disable, reset password
export const PATCH = route(async (request, { session, params }) => {
  const { id } = await params;
  if (!ObjectId.isValid(id)) return fail('User not found.', 404);
  const b = await readJson(request);
  const db = await getDb();
  const users = db.collection('users');
  const target = await users.findOne({ _id: new ObjectId(id) });
  if (!target) return fail('User not found.', 404);
  const self = id === session.user.id;

  const set = {};
  const unset = {};
  if ('active' in b) {
    if (self && !b.active) return fail('You cannot disable your own account.');
    set.active = !!b.active;
  }
  if ('role' in b) {
    const role = b.role === 'admin' ? 'admin' : 'customer';
    if (self && role !== target.role) return fail('You cannot change your own role.');
    set.role = role;
  }
  if (['name', 'email', 'mobile', 'password'].some((k) => k in b)) {
    const merged = { name: target.name, email: target.email, mobile: target.mobile || '', ...b };
    const error = validateUser(merged, { password: 'optional' });
    if (error) return fail(error);
    const email = normEmail(merged.email);
    const mobile = normMobile(merged.mobile);
    const dup = await duplicateError(db, { email, mobile }, id);
    if (dup) return fail(dup, 409);
    set.name = String(merged.name).trim();
    set.email = email;
    if (mobile) set.mobile = mobile; else unset.mobile = '';
    if (b.password) set.passwordHash = await hashPassword(String(b.password));
  }
  if (!Object.keys(set).length) return fail('Nothing to update.');
  set.updatedAt = new Date();
  await users.updateOne({ _id: target._id }, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) });
  return ok({ user: publicUser(await users.findOne({ _id: target._id })) });
}, { admin: true });