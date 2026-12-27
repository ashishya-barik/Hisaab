import { ObjectId } from 'mongodb';
import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { checkPassword } from '@/lib/auth';
import { hashPassword } from '@/lib/users';

export const POST = route(async (request, { session }) => {
  if (session.impersonator) return fail('The password cannot be changed while you are viewing this account as super admin.', 403);
  const b = await readJson(request);
  const current = String(b.current ?? '');
  const next = String(b.next ?? '');
  if (next.length < 8 || next.length > 72) return fail('The new password must be 8 to 72 characters.');
  if (next === current) return fail('The new password must be different from the current one.');

  const users = (await getDb()).collection('users');
  const doc = await users.findOne({ _id: new ObjectId(session.user.id) });
  if (!(await checkPassword(current, doc.passwordHash))) return fail('The current password is wrong.');
  await users.updateOne({ _id: doc._id }, { $set: { passwordHash: await hashPassword(next), updatedAt: new Date() } });
  return ok();
});