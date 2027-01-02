import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { guard, ownerId } from '@/lib/records';
import { confirmDraft, draftView, findDraft } from '@/lib/upiDrafts';

// Open a draft. Each payment is marked new, already added, or possibly already added.
export const GET = route(async (request, { session, params }) => {
  const { id } = await params;
  const denied = guard(session);
  if (denied) return denied;
  const db = await getDb();
  const uid = ownerId(session);
  const draft = await findDraft(db, uid, id);
  if (!draft) return fail('This draft was not found. It may have been confirmed or discarded.', 404);
  return ok({ draft: await draftView(db, uid, draft) });
});

// Confirm: add the ticked payments to Expenses, then the draft is gone
export const POST = route(async (request, { session, params }) => {
  const { id } = await params;
  const denied = guard(session);
  if (denied) return denied;
  const db = await getDb();
  const uid = ownerId(session);
  const draft = await findDraft(db, uid, id);
  if (!draft) return fail('This draft was not found. It may have been confirmed already.', 404);
  const r = await confirmDraft(db, uid, draft, await readJson(request));
  if (r.error) return fail(r.error);
  return ok({ items: r.items, added: r.added, duplicates: r.duplicates }, 201);
});

// Discard a draft
export const DELETE = route(async (request, { session, params }) => {
  const { id } = await params;
  const denied = guard(session);
  if (denied) return denied;
  const db = await getDb();
  const draft = await findDraft(db, ownerId(session), id);
  if (!draft) return fail('This draft was not found.', 404);
  await db.collection('import_drafts').deleteOne({ _id: draft._id, userId: draft.userId });
  return ok({});
});