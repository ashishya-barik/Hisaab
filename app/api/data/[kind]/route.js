import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { KINDS, guard, ownerId, tooMany } from '@/lib/records';
import { currencyDecimals } from '@/lib/format';

// Add an expense, income entry or loan for the signed-in customer.  kind: expenses | extras | sources | loans
export const POST = route(async (request, { session, params }) => {
  const { kind } = await params;
  const cfg = Object.hasOwn(KINDS, kind) ? KINDS[kind] : null;
  if (!cfg) return fail('Unknown record type.', 404);
  const denied = guard(session);
  if (denied) return denied;
  const db = await getDb();
  const uid = ownerId(session);
  if (await tooMany(db, cfg.coll, uid)) return fail('You have reached the limit for this module.', 400);
  const r = await cfg.clean(await readJson(request), { db, uid, dec: currencyDecimals(session.user.currency) });
  if (r.error) return fail(r.error);
  const doc = { ...r.doc, userId: uid, createdAt: new Date() };
  const inserted = await db.collection(cfg.coll).insertOne(doc);
  return ok({ item: cfg.out({ ...doc, _id: inserted.insertedId }) }, 201);
});