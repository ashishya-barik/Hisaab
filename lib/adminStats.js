// Numbers for the super admin dashboard. Everything comes from the users collection.
import { getDb } from './db';
import pkg from '../package.json';

const DAY = 24 * 60 * 60 * 1000;
export const TZ = process.env.APP_TIMEZONE || 'Asia/Kolkata'; // used to decide which calendar day a signup belongs to

const dayKey = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD
const dayLabel = (d) => new Date(d).toLocaleDateString('en-IN', { timeZone: TZ, day: 'numeric', month: 'short' });
const customers = { role: 'customer' };
const brief = (u, field) => ({ id: String(u._id), name: u.name, email: u.email, at: u[field] ? new Date(u[field]).toISOString() : null });

export async function getAdminStats() {
  const db = await getDb();
  const users = db.collection('users');
  const now = Date.now();
  const d7 = new Date(now - 7 * DAY), d30 = new Date(now - 30 * DAY), d60 = new Date(now - 60 * DAY);

  // Database check
  const started = Date.now();
  let dbOk = true;
  try { await db.command({ ping: 1 }); } catch (e) { dbOk = false; }
  const dbMs = Date.now() - started;

  const [total, active, disabled, admins, new7, new30, prev30, in7, in30, never, recent30, mix, newest, lastIn] = await Promise.all([
    users.countDocuments(customers),
    users.countDocuments({ ...customers, active: { $ne: false } }),
    users.countDocuments({ ...customers, active: false }),
    users.countDocuments({ role: 'admin' }),
    users.countDocuments({ ...customers, createdAt: { $gte: d7 } }),
    users.countDocuments({ ...customers, createdAt: { $gte: d30 } }),
    users.countDocuments({ ...customers, createdAt: { $gte: d60, $lt: d30 } }),
    users.countDocuments({ ...customers, lastLoginAt: { $gte: d7 } }),
    users.countDocuments({ ...customers, lastLoginAt: { $gte: d30 } }),
    users.countDocuments({ ...customers, lastLoginAt: { $exists: false } }),
    users.find({ ...customers, createdAt: { $gte: d30 } }, { projection: { createdAt: 1 } }).toArray(),
    users.find(customers, { projection: { currency: 1, incomeMode: 1 } }).limit(5000).toArray(),
    users.find(customers).sort({ createdAt: -1 }).limit(5).toArray(),
    users.find({ ...customers, lastLoginAt: { $exists: true } }).sort({ lastLoginAt: -1 }).limit(5).toArray(),
  ]);

  // Signups per day, last 30 days (oldest first)
  const days = Array.from({ length: 30 }, (_, i) => { const t = now - (29 - i) * DAY; return { key: dayKey(t), label: dayLabel(t), count: 0 }; });
  const index = new Map(days.map((d, i) => [d.key, i]));
  for (const u of recent30) { const i = index.get(dayKey(u.createdAt)); if (i !== undefined) days[i].count += 1; }

  const tally = (pick, fallback) => {
    const m = new Map();
    for (const u of mix) { const k = pick(u) || fallback; m.set(k, (m.get(k) || 0) + 1); }
    return [...m].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  };

  return {
    total, active, disabled, admins, new7, new30, prev30, in7, in30, never,
    days,
    currencies: tally((u) => u.currency, 'INR'),
    incomeTypes: tally((u) => (u.incomeMode === 'daily' ? 'Daily wage' : 'Fixed salary'), 'Fixed salary'),
    newest: newest.map((u) => brief(u, 'createdAt')),
    lastIn: lastIn.map((u) => brief(u, 'lastLoginAt')),
    system: {
      version: pkg.version,
      next: String(pkg.dependencies?.next || '').replace(/^[^\d]*/, ''),
      node: process.version.replace(/^v/, ''),
      env: process.env.NODE_ENV === 'production' ? 'Production' : 'Development',
      dbName: process.env.MONGODB_DB || 'hisaab',
      dbOk, dbMs,
      time: new Date(now).toLocaleString('en-IN', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' }),
      tz: TZ,
    },
  };
}