import { NextResponse } from 'next/server';
import { route, ok, fail } from '@/lib/api';
import { getDb } from '@/lib/db';
import { guard, ownerId } from '@/lib/records';
import { IMPORT_APPS, MAX_ROWS, parseCsv, parseStatementText, withKeys } from '@/lib/upiImport';
import { pdfToText, passwordProblem } from '@/lib/pdfText';
import { createDraft, draftSummary, draftView } from '@/lib/upiDrafts';

const MAX_BYTES = 5 * 1024 * 1024;

// Your saved drafts
export const GET = route(async (_request, { session }) => {
  const denied = guard(session);
  if (denied) return denied;
  const db = await getDb();
  const list = await db.collection('import_drafts').find({ userId: ownerId(session) }).sort({ createdAt: -1 }).limit(10).toArray();
  return ok({ drafts: list.map(draftSummary) });
});

// Upload a PhonePe or Google Pay statement. It is read, turned into a draft and nothing is added to Expenses yet.
export const POST = route(async (request, { session }) => {
  const denied = guard(session);
  if (denied) return denied;
  if (session.user.currency !== 'INR') return fail('UPI statements are in rupees. Change your currency to INR in Settings, then import again.');
  let form;
  try { form = await request.formData(); } catch (e) { return fail('Choose a statement file to upload.'); }
  const app = String(form.get('app') || '');
  const file = form.get('file');
  if (!IMPORT_APPS.includes(app)) return fail('Choose PhonePe or Google Pay.');
  if (!file || typeof file === 'string' || !file.size) return fail('Choose a statement file to upload.');
  if (file.size > MAX_BYTES) return fail('This file is bigger than 5 MB. Download a shorter period and try again.');

  const buf = Buffer.from(await file.arrayBuffer());
  const isPdf = buf.subarray(0, 5).toString('latin1') === '%PDF-';
  const isCsv = /\.(csv|txt)$/i.test(file.name || '') && !isPdf;
  if (!isPdf && !isCsv) return fail('Upload the statement as a PDF or a CSV file.');

  let parsed;
  try {
    if (isPdf) {
      const text = await pdfToText(buf, String(form.get('password') || '').slice(0, 200));
      const other = app === 'PhonePe' ? /google\s*pay|gpay/i : /phonepe/i;
      const own = app === 'PhonePe' ? /phonepe/i : /google\s*pay|gpay/i;
      if (other.test(text) && !own.test(text)) return fail(`This looks like a ${app === 'PhonePe' ? 'Google Pay' : 'PhonePe'} statement. Choose that app and upload it again.`);
      parsed = parseStatementText(text, app);
    } else {
      parsed = parseCsv(buf.toString('utf8'), app);
      if (parsed.headerMissing) return fail('Could not find the columns in this CSV. It needs at least a Date column and an Amount (or Debit) column.');
    }
  } catch (e) {
    const locked = passwordProblem(e);
    if (locked) { // the browser then asks for the password and sends the same file again
      return NextResponse.json({ needsPassword: true, error: locked === 'wrong' ? 'That password did not open the PDF. Check it and try again.' : 'This statement is password protected. Enter its password to read it.' }, { status: 422 });
    }
    if (e?.code === 'TOO_LONG') return fail('This statement has too many pages. Download a shorter period and try again.');
    console.error('[hisaab import]', e);
    return fail('Could not read this file. Download the statement again and try once more.');
  }

  if (!parsed.rows.length) {
    const s = parsed.stats;
    return fail(s.received || s.failed ? `No sent payments found. This file has ${s.received} received and ${s.failed} failed or pending payments, which are not imported.` : 'No payments found in this file. Check that it is the full statement from the app.');
  }
  if (parsed.rows.length > MAX_ROWS) return fail(`This statement has ${parsed.rows.length} payments. Upload a shorter period (up to ${MAX_ROWS} at a time).`);

  const db = await getDb();
  const uid = ownerId(session);
  const made = await createDraft(db, uid, { app, fileName: file.name, rows: withKeys(parsed.rows), stats: parsed.stats });
  if (made.error) return fail(made.error);
  return ok({ draft: await draftView(db, uid, made.draft) }, 201);
});