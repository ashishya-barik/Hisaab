// User rules shared by every API route: cleaning input, checking it, and the safe shape sent to the browser.
import bcrypt from 'bcryptjs';
import { ObjectId } from 'mongodb';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normEmail = (v) => String(v ?? '').trim().toLowerCase();
export const normMobile = (v) => String(v ?? '').replace(/\D/g, '');
export const hashPassword = (password) => bcrypt.hash(password, 10);

// Never send passwordHash to the browser
export const publicUser = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  mobile: u.mobile || '',
  role: u.role, // 'customer' or 'admin' (super admin)
  active: u.active !== false,
  photo: u.photo || '',
  currency: u.currency || 'INR',
  incomeMode: u.incomeMode || 'salary',
  createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : '',
});

// password: 'required' | 'optional' (checked only if given) | 'none'
export function validateUser(b, { password = 'required' } = {}) {
  const name = String(b.name ?? '').trim();
  if (name.length < 2 || name.length > 80) return 'Enter the full name (2 to 80 characters).';
  const email = normEmail(b.email);
  if (!EMAIL.test(email) || email.length > 254) return 'Enter a valid email address.';
  const typed = String(b.mobile ?? '').trim();
  if (typed && (normMobile(typed).length < 7 || normMobile(typed).length > 15)) return 'Enter a valid mobile number.';
  const pw = b.password == null ? '' : String(b.password);
  if ((password === 'required' || (password === 'optional' && pw)) && (pw.length < 8 || pw.length > 72)) {
    return 'The password must be 8 to 72 characters.';
  }
  return null;
}

export async function duplicateError(db, { email, mobile }, exceptId) {
  const users = db.collection('users');
  const other = exceptId ? { _id: { $ne: new ObjectId(exceptId) } } : {};
  if (email && (await users.findOne({ email, ...other }))) return 'This email is already registered.';
  if (mobile && (await users.findOne({ mobile, ...other }))) return 'This mobile number is already registered.';
  return null;
}

export async function newUserDoc({ name, email, mobile, password, role = 'customer', createdBy = null }) {
  const now = new Date();
  const m = normMobile(mobile);
  return {
    name: String(name).trim(),
    email: normEmail(email),
    ...(m ? { mobile: m } : {}),
    passwordHash: await hashPassword(String(password)),
    role,
    active: true,
    currency: 'INR',
    incomeMode: 'salary',
    createdBy,
    createdAt: now,
    updatedAt: now,
  };
}