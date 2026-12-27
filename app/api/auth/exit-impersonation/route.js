import { route, ok, fail } from '@/lib/api';
import { startSession } from '@/lib/auth';

// Super admin goes back to their own account after viewing a customer
export const POST = route(async (request, { session }) => {
  if (!session.impersonator) return fail('You are not viewing another account.');
  await startSession(session.impersonator.id);
  return ok({ next: '/admin' });
});