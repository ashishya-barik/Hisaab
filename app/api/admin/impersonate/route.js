import { ObjectId } from 'mongodb';
import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { startSession } from '@/lib/auth';

// "Login to the customer": the super admin sees the app as that customer
export const POST = route(async (request, { session }) => {
  const { userId } = await readJson(request);
  if (!ObjectId.isValid(userId)) return fail('User not found.', 404);
  const target = await (await getDb()).collection('users').findOne({ _id: new ObjectId(userId) });
  if (!target || target.role !== 'customer') return fail('Only customer accounts can be opened.');
  if (target.active === false) return fail('This customer is disabled. Enable the account first.');
  await startSession(target._id, session.user.id);
  return ok({ next: '/dashboard' });
}, { admin: true });