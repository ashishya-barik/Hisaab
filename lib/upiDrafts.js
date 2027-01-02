// Draft imports: a parsed UPI statement waits here until the customer has checked it and confirmed.
// Nothing reaches the expenses list before that. Duplicates are checked when the draft is opened and again on confirm.
import { ObjectId } from 'mongodb';
import { KINDS, isValidDate } from './records';
import { EXPENSE_TYPES } from './data';
import { IMPORT_CATEGORIES, suggestCategory, normId } from './upiImport';

const MAX_DRAFTS = 5;
const MAX_EXPENSES = 20000; // same limit as the Expenses module
const text = (v, max) => String(v ?? '').trim().slice(0, max);
const notFuture = (s) => s <= new Date(Date.now() + 864e5).toISOString().slice(0, 10);

// new = not in Hisaab yet | duplicate = already in Hisaab (same transaction) | possible = a hand-entered UPI expense
// with the same date and amount and no transaction number, so it may be the same payment
export async function classify(db, uid, rows) {
  const coll = db.collection('expenses');
  const keys = [...new Set(rows.flatMap((r) => r.keys))];
  const fps = rows.filter((r) => !r.ids.length).map((r) => r.fp);
  const ids = [...new Set(rows.flatMap((r) => r.ids))];
  const idForms = [...new Set([...ids, ...ids.map((x) => x.toLowerCase())])];
  const known = new Set();
  if (keys.length) {
    const hit = await coll.find({ userId: uid, $or: [{ importIds: { $in: keys } }, { 'extra.txnId': { $in: idForms } }, { fpKey: { $in: fps } }] }).toArray();
    for (const d of hit) {
      (d.importIds || []).forEach((k) => known.add(k));
      if (d.extra?.txnId) known.add(`tx:${normId(d.extra.txnId)}`);
      if (d.fpKey) known.add(d.fpKey);
    }
  }
  const dates = [...new Set(rows.map((r) => r.date))];
  const manual = new Map(); // "date|paise" -> how many hand-entered UPI expenses look like it
  if (dates.length) {
    const same = await coll.find({ userId: uid, method: 'UPI', date: { $in: dates } }).toArray();
    for (const d of same) {
      if ((d.importIds && d.importIds.length) || d.extra?.txnId) continue;
      const k = `${d.date}|${Math.round(d.amount * 100)}`;
      manual.set(k, (manual.get(k) || 0) + 1);
    }
  }
  const status = new Map();
  for (const r of rows) {
    if (r.keys.some((k) => known.has(k))) { status.set(r.id, 'duplicate'); continue; }
    const k = `${r.date}|${Math.round(r.amount * 100)}`;
    if ((manual.get(k) || 0) > 0) { manual.set(k, manual.get(k) - 1); status.set(r.id, 'possible'); continue; }
    status.set(r.id, 'new');
  }
  return status;
}

export async function createDraft(db, uid, { app, fileName, rows, stats }) {
  const drafts = db.collection('import_drafts');
  if ((await drafts.countDocuments({ userId: uid })) >= MAX_DRAFTS) return { error: `You already have ${MAX_DRAFTS} drafts. Confirm or discard one first.` };
  const doc = {
    userId: uid, app, fileName: text(fileName, 120), createdAt: new Date(), stats,
    rows: rows.map((r) => ({ id: r.id, date: r.date, time: r.time, amount: r.amount, payee: r.payee, primary: r.primary, ids: r.ids, keys: r.keys, fp: r.fp, category: suggestCategory(r.payee) })),
  };
  const r = await drafts.insertOne(doc);
  return { draft: { ...doc, _id: r.insertedId } };
}

export const draftSummary = (d) => ({ id: String(d._id), app: d.app, fileName: d.fileName, createdAt: d.createdAt, count: d.rows.length });

export async function draftView(db, uid, d) {
  const status = await classify(db, uid, d.rows);
  const rows = d.rows.map((r) => ({ id: r.id, date: r.date, time: r.time, amount: r.amount, payee: r.payee, txnId: r.primary, category: r.category, status: status.get(r.id) }));
  const count = (s) => rows.filter((r) => r.status === s).length;
  return { ...draftSummary(d), stats: d.stats, rows, counts: { new: count('new'), duplicate: count('duplicate'), possible: count('possible') } };
}

export async function findDraft(db, uid, id) {
  if (!ObjectId.isValid(id)) return null;
  return db.collection('import_drafts').findOne({ _id: new ObjectId(id), userId: uid });
}

// body.rows = [{ id, include, category, remarks }]. Amount, date, payee and transaction numbers always come from the
// saved draft, never from the browser.
export async function confirmDraft(db, uid, draft, body) {
  const status = await classify(db, uid, draft.rows);
  const picks = new Map((Array.isArray(body?.rows) ? body.rows : []).map((r) => [String(r?.id), r]));
  const docs = [];
  let duplicates = 0;
  for (const r of draft.rows) {
    const p = picks.get(r.id);
    if (!p || p.include !== true) continue;
    if (status.get(r.id) === 'duplicate') { duplicates++; continue; }
    if (!isValidDate(r.date) || !notFuture(r.date)) continue;
    const category = IMPORT_CATEGORIES.includes(p.category) && EXPENSE_TYPES.includes(p.category) ? p.category : 'Other';
    docs.push({
      userId: uid, amount: r.amount, date: r.date, category, method: 'UPI', remarks: text(p.remarks, 100) || text(r.payee, 100),
      extra: { app: draft.app, ...(r.primary ? { txnId: text(r.primary, 100) } : {}) },
      importIds: r.keys, fpKey: r.fp, source: 'upi-import', createdAt: new Date(),
    });
  }
  if (!docs.length) return { error: duplicates ? 'Those payments are already in your expenses.' : 'Tick at least one payment to add.' };
  if ((await db.collection('expenses').countDocuments({ userId: uid })) + docs.length > MAX_EXPENSES) return { error: 'This would go over the limit for the Expenses module.' };

  let added = docs;
  try {
    await db.collection('expenses').insertMany(docs, { ordered: false });
  } catch (e) {
    const errs = [].concat(e?.writeErrors ?? []); // a payment added by another tab a moment ago is refused by the database
    if (!errs.length) throw e;
    const bad = new Set(errs.map((w) => w.index ?? w.err?.index));
    added = docs.filter((_, i) => !bad.has(i));
    duplicates += docs.length - added.length;
  }
  await db.collection('import_drafts').deleteOne({ _id: draft._id, userId: uid });
  return { items: added.map(KINDS.expenses.out), added: added.length, duplicates };
}