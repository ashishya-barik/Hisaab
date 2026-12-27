// Sessions: a signed cookie that holds only the user id. The user is loaded from the database on every request,
// so disabling a user takes effect straight away.
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';
import { getDb } from './db';
import { publicUser } from './users';

const COOKIE = 'hisaab_session';
const DAYS = 7;

const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error('AUTH_SECRET must be set in .env.local (at least 32 characters)');
  return new TextEncoder().encode(s);
};

export const checkPassword = (password, hash) => bcrypt.compare(password, hash);
export const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10); // so a wrong email takes as long as a wrong password

// impersonatorId is set when a super admin is viewing a customer's account
export async function startSession(userId, impersonatorId) {
  const token = await new SignJWT(impersonatorId ? { adm: String(impersonatorId) } : {})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${DAYS}d`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

// Returns { user, impersonator } or null
export async function getSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  let payload;
  try { ({ payload } = await jwtVerify(token, secret())); } catch (e) { return null; }
  if (!ObjectId.isValid(payload.sub)) return null;
  const users = (await getDb()).collection('users');
  const user = await users.findOne({ _id: new ObjectId(payload.sub) });
  if (!user || user.active === false) return null;
  let impersonator = null;
  if (payload.adm) {
    const admin = ObjectId.isValid(payload.adm) ? await users.findOne({ _id: new ObjectId(payload.adm) }) : null;
    if (!admin || admin.active === false || admin.role !== 'admin' || user.role !== 'customer') return null;
    impersonator = publicUser(admin);
  }
  return { user: publicUser(user), impersonator };
}

export const homeFor = (session) => (session.user.role === 'admin' ? '/admin' : '/dashboard');