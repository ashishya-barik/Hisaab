// One MongoDB connection shared by the whole server. Settings come from .env.local (see .env.example).
import { MongoClient } from 'mongodb';
import { newUserDoc } from './users';

const state = (globalThis._hisaabMongo ||= { promise: null });

export function getDb() {
  if (!state.promise) {
    state.promise = connect().catch((e) => { state.promise = null; throw e; }); // retry on the next request
  }
  return state.promise;
}

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set. Add it to .env.local');
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || 'hisaab');
  const users = db.collection('users');
  await users.createIndex({ email: 1 }, { unique: true });
  await users.createIndex({ mobile: 1 }, { unique: true, partialFilterExpression: { mobile: { $type: 'string' } } });
  // Every module's documents carry the owner's userId, so these keep each user's data quick to load
  await db.collection('expenses').createIndex({ userId: 1, date: -1 });
  // UPI statement import: the database itself refuses the same payment twice, and unconfirmed drafts clear after 30 days
  await db.collection('expenses').createIndex({ userId: 1, importIds: 1 }, { unique: true, partialFilterExpression: { importIds: { $exists: true } } });
  await db.collection('import_drafts').createIndex({ userId: 1, createdAt: -1 });
  await db.collection('import_drafts').createIndex({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });
  await db.collection('incomes').createIndex({ userId: 1, kind: 1 });
  await db.collection('loans').createIndex({ userId: 1 });
  await seedSuperAdmin(users);
  return db;
}

// Creates the first super admin from ADMIN_EMAIL / ADMIN_PASSWORD when the database has none.
async function seedSuperAdmin(users) {
  if (await users.countDocuments({ role: 'admin' })) return;
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) {
    console.warn('[hisaab] No super admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local and restart.');
    return;
  }
  await users.insertOne(await newUserDoc({ name: 'Super Admin', email, password, role: 'admin' }));
  console.log(`[hisaab] Super admin created: ${email}`);
}