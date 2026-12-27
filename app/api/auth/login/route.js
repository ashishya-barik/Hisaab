import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { checkPassword, DUMMY_HASH, startSession } from '@/lib/auth';
import { publicUser, normEmail, normMobile } from '@/lib/users';

// Simple limiter kept in memory: 5 wrong passwords, then a 10 minute wait.
// (Use a shared store such as Redis if you run more than one server.)
const failures = new Map();
const LIMIT = 5;
const WAIT = 10 * 60 * 1000;

export const POST = route(async (request) => {
  const b = await readJson(request);
  const identifier = String(b.identifier ?? '').trim();
  const password = String(b.password ?? '');
  if (!identifier || !password) return fail('Enter your email or mobile number and your password.');

  const key = `${request.headers.get('x-forwarded-for') || 'local'}|${identifier.toLowerCase()}`;
  const seen = failures.get(key);
  if (seen && seen.count >= LIMIT && Date.now() < seen.until) return fail('Too many wrong attempts. Please try again in 10 minutes.', 429);

  const users = (await getDb()).collection('users');
  const user = await users.findOne(identifier.includes('@') ? { email: normEmail(identifier) } : { mobile: normMobile(identifier) });
  const good = await checkPassword(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !good) {
    failures.set(key, { count: (seen && Date.now() < seen.until ? seen.count : 0) + 1, until: Date.now() + WAIT });
    return fail('Wrong email, mobile number or password.', 401);
  }
  if (user.active === false) return fail('Your account is disabled. Please contact the administrator.', 403);

  failures.delete(key);
  await users.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } }); // shown on the super admin dashboard
  await startSession(user._id);
  return ok({ user: publicUser(user), next: user.role === 'admin' ? '/admin' : '/dashboard' });
}, { auth: false });