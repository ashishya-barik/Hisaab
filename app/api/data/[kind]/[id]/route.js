import { ObjectId } from 'mongodb';
import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { KINDS, guard, ownerId, isValidDate } from '@/lib/records';

// Find a record only if it belongs to the signed-in customer
async function mine(cfg, id, session) {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  const doc = await db.collection(cfg.coll).findOne({ _id: new ObjectId(id), userId: ownerId(session) });
  return doc && cfg.mine(doc) ? { db, doc } : null;
}
const pick = (kind) => (Object.hasOwn(KINDS, kind) ? KINDS[kind] : null);

// Delete one of your own records
export const DELETE = route(async (request, { session, params }) => {
  const { kind, id } = await params;
  const cfg = pick(kind);
  if (!cfg) return fail('Unknown record type.', 404);
  const denied = guard(session);
  if (denied) return denied;
  const found = await mine(cfg, id, session);
  if (!found) return fail('Record not found.', 404);
  await found.db.collection(cfg.coll).deleteOne({ _id: found.doc._id, userId: found.doc.userId });
  return ok({});
});

// The only edit in the app: stop or resume a recurring income (sets or clears its end date)
export const PATCH = route(async (request, { session, params }) => {
  const { kind, id } = await params;
  const cfg = pick(kind);
  if (kind !== 'sources' || !cfg) return fail('This record cannot be edited.', 400);
  const denied = guard(session);
  if (denied) return denied;
  const found = await mine(cfg, id, session);
  if (!found) return fail('Record not found.', 404);
  const { end } = await readJson(request);
  if (end !== '' && !isValidDate(end)) return fail('Choose a valid date.');
  await found.db.collection(cfg.coll).updateOne({ _id: found.doc._id, userId: found.doc.userId }, { $set: { end, updatedAt: new Date() } });
  return ok({ item: cfg.out({ ...found.doc, end }) });
});