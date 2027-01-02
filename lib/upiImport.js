// Reads a PhonePe or Google Pay statement (PDF text or CSV) and returns the payments the customer SENT.
// Only successful payments that went out are kept: received money, failed and pending payments are left out.
// Pure functions only (no database), so they are easy to test.
import { EXPENSE_TYPES } from './data';

export const IMPORT_APPS = ['PhonePe', 'Google Pay'];
export const MAX_ROWS = 2000;

// ---- Dates -------------------------------------------------------------------------------------------------------
const MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7,
  aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};
const p2 = (n) => String(n).padStart(2, '0');
function iso(y, m, d) {
  y = +y; m = +m; d = +d;
  if (!(y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${p2(m)}-${p2(d)}` : null;
}
const monthNo = (w) => MONTHS[String(w).toLowerCase()] || 0;

// Every date format seen in PhonePe / Google Pay statements and in bank CSV files
const DATE_FORMS = [
  [/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/g, (m) => iso(m[3], monthNo(m[1]), m[2])], // Dec 28, 2024
  [/\b(\d{1,2})(?:st|nd|rd|th)?[\s-]*([A-Za-z]{3,9})\.?,?[\s-]*(\d{4})\b/g, (m) => iso(m[3], monthNo(m[2]), m[1])], // 28 Dec, 2024 | 28Dec,2024
  [/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m) => iso(m[1], m[2], m[3])], // 2024-12-28
  [/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/g, (m) => iso(m[3], m[2], m[1])], // 28/12/2024 (day first)
];
function findDates(text) {
  const found = [];
  for (const [re, make] of DATE_FORMS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      const d = make(m);
      if (d) found.push({ index: m.index, end: m.index + m[0].length, iso: d });
    }
  }
  found.sort((a, b) => a.index - b.index || b.end - a.end);
  const out = [];
  let last = -1;
  for (const f of found) if (f.index >= last) { out.push(f); last = f.end; }
  return out;
}
function timeOf(t) {
  const m = /\b(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?/.exec(t);
  if (!m) return '';
  let h = +m[1];
  if (m[3]) { const pm = m[3].toLowerCase() === 'pm'; if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12; }
  return h <= 23 && +m[2] <= 59 ? `${p2(h)}:${m[2]}` : '';
}

// ---- Payments ----------------------------------------------------------------------------------------------------
const AMOUNT = /(?:₹|Rs\.?|INR)\s*([\d,]+(?:\.\d{1,2})?)/i;
const FAILED = /\b(fail(?:ed|ure)?|declined|cancel+ed|pending|expired|reversed|rejected|unsuccessful|refund(?:ed)?|in progress)\b/i;
const toAmount = (s) => { const n = Number(String(s).replace(/,/g, '')); return Number.isFinite(n) && n > 0 && n < 1e9 ? Math.round(n * 100) / 100 : null; };
export const normId = (s) => String(s || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();

// Transaction numbers printed in a statement. The first one found is the one the customer sees in the app.
const ID_FORMS = [
  /UPI\s*Transaction\s*ID\s*[:#]?\s*([A-Za-z0-9]{8,})/i, // Google Pay
  /Transaction\s*ID\s*[:#]?\s*([A-Za-z0-9]{8,})/i, // PhonePe (T2412...)
  /UTR\s*(?:No\.?|Number)?\s*[:#]?\s*([A-Za-z0-9]{8,})/i,
  /(?:Txn\s*ID|Ref(?:erence)?\s*(?:No\.?|ID|Number)|RRN)\s*[:#]?\s*([A-Za-z0-9]{8,})/i,
];
function idsIn(t) {
  const list = [];
  for (const re of ID_FORMS) {
    const m = re.exec(t);
    if (m && !list.includes(m[1])) list.push(m[1]);
  }
  // Also the UTR of a PhonePe row, which sits after the Transaction ID
  const utr = /UTR\s*(?:No\.?|Number)?\s*[:#]?\s*([A-Za-z0-9]{8,})/i.exec(t);
  if (utr && !list.includes(utr[1])) list.push(utr[1]);
  return list;
}

const PAYEE_START = /(?:Paid\s+to|Sent\s+to|Payment\s+to|Transfer(?:red)?\s+to|Received\s+from)\s+/i;
const PAYEE_STOP = /\s+(?:Transaction\s*ID|UPI\s*Transaction|UTR|UPI\s*Ref|Paid\s+by|Debited\s+from|Credited\s+to|Received\s+in|Ref(?:erence)?\s*(?:No|ID)|DEBIT\b|CREDIT\b|₹|INR\s*\d|Rs\.?\s*\d|\d{1,2}:\d{2})/;
function payeeOf(t) {
  const m = PAYEE_START.exec(t);
  if (!m) return '';
  let rest = t.slice(m.index + m[0].length);
  const stop = PAYEE_STOP.exec(rest);
  if (stop) rest = rest.slice(0, stop.index);
  return rest.replace(/\s+/g, ' ').replace(/[\s:,-]+$/, '').trim().slice(0, 100);
}

// sent | received | unclear
function directionOf(t) {
  if (/\bDEBIT\b/.test(t)) return 'sent'; // PhonePe prints DEBIT or CREDIT in capitals
  if (/\bCREDIT\b/.test(t)) return 'received';
  if (/\b(?:Received\s+from|Received\s+in|Credited\s+to|Money\s+received)\b/i.test(t)) return 'received';
  if (/\b(?:Paid\s+to|Sent\s+to|Payment\s+to|Transfer(?:red)?\s+to|Money\s+sent)\b/i.test(t)) return 'sent';
  return 'unclear';
}

function amountOf(t) {
  let m = AMOUNT.exec(t);
  if (m) return toAmount(m[1]);
  m = /\b(?:DEBIT|CREDIT)\b\s*[^\d\s]?\s*([\d,]+(?:\.\d{1,2})?)/.exec(t); // the rupee sign was lost when the PDF was read
  if (m) return toAmount(m[1]);
  const all = t.match(/\b\d{1,3}(?:,\d{2,3})*\.\d{2}\b/g);
  return all ? toAmount(all[all.length - 1]) : null;
}

const NOISE = [
  /Page\s+\d+\s*(?:of|\/)\s*\d+/gi,
  /Date\s*(?:&|and)?\s*time\s+Transaction\s+details\s+(?:Type\s+)?Amount/gi,
  /Date\s+Transaction\s+Details\s+Type\s+Amount/gi,
];

// One statement row, from its date up to the next date
function readChunk(chunk, date) {
  const t = chunk.replace(/\s+/g, ' ').trim();
  const dir = directionOf(t);
  if (dir === 'unclear') return { skip: 'unclear' };
  if (dir === 'received') return { skip: 'received' };
  const payee = payeeOf(t);
  if (FAILED.test(t)) return { skip: 'failed' }; // any failed / pending / reversed wording: only successful payments are imported
  const amount = amountOf(t);
  if (!amount) return { skip: 'unclear' };
  const ids = idsIn(t);
  return { row: { date, time: timeOf(t), amount, payee: payee || 'UPI payment', primary: ids[0] || '', ids: ids.map(normId) } };
}

// The text of a PhonePe / Google Pay PDF
export function parseStatementText(text, app) {
  let t = String(text || '');
  for (const n of NOISE) t = t.replace(n, ' ');
  const dates = findDates(t);
  const stats = { sent: 0, received: 0, failed: 0, unclear: 0 };
  const rows = [];
  dates.forEach((d, i) => {
    const chunk = t.slice(d.index, i + 1 < dates.length ? dates[i + 1].index : t.length);
    const r = readChunk(chunk, d.iso);
    if (r.row) { rows.push(r.row); stats.sent++; }
    else if (r.skip === 'unclear' && !idsIn(chunk).length) { /* a date in a heading or footer, not a payment */ }
    else stats[r.skip]++;
  });
  return { rows, stats, app };
}

// ---- CSV ---------------------------------------------------------------------------------------------------------
function csvRows(text) {
  const src = String(text).replace(/^\uFEFF/, '');
  const first = src.split(/\r?\n/).slice(0, 5).join('\n');
  const delim = [',', ';', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && src[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const HEADS = {
  date: /^(date|time|date\s*(?:&|and)?\s*time|transaction\s*date|txn\s*date|timestamp|created.*)$/i,
  details: /(detail|description|narration|particular|merchant|payee|beneficiary|paid\s*to|counter.?party|name)/i,
  amount: /^(amount|txn\s*amount|transaction\s*amount|amount\s*\(.*\)|amount\s*in\s*.*)$/i,
  debit: /(debit|withdraw|paid\s*out|amount\s*sent|money\s*out|\bdr\b)/i,
  credit: /(credit|deposit|received|money\s*in|\bcr\b)/i,
  type: /^(type|dr\s*\/\s*cr|cr\s*\/\s*dr|transaction\s*type|direction|credit\s*\/\s*debit|debit\s*\/\s*credit)$/i,
  status: /status/i,
  id: /(transaction\s*id|txn\s*id|utr|upi\s*ref|reference|ref\s*no|rrn|\bid$)/i,
};

export function parseCsv(text, app) {
  const all = csvRows(text);
  const at = all.slice(0, 20).findIndex((r) => r.some((c) => HEADS.date.test(c.trim())) && r.some((c) => HEADS.amount.test(c.trim()) || HEADS.debit.test(c) || HEADS.credit.test(c)));
  if (at < 0) return { rows: [], stats: { sent: 0, received: 0, failed: 0, unclear: 0 }, app, headerMissing: true };
  const head = all[at].map((c) => c.trim());
  const col = {};
  for (const k of ['date', 'amount', 'type', 'status', 'debit', 'credit']) col[k] = head.findIndex((c) => HEADS[k].test(c));
  col.details = head.findIndex((c, i) => HEADS.details.test(c) && i !== col.date && !HEADS.id.test(c));
  col.ids = head.map((c, i) => (HEADS.id.test(c) && i !== col.amount ? i : -1)).filter((i) => i >= 0);
  const stats = { sent: 0, received: 0, failed: 0, unclear: 0 };
  const rows = [];
  for (const r of all.slice(at + 1)) {
    const cell = (i) => (i >= 0 ? String(r[i] ?? '').trim() : '');
    const dateText = cell(col.date);
    const d = findDates(dateText)[0];
    if (!d) continue; // blank or summary line
    const details = cell(col.details).replace(/\s+/g, ' ');
    const kind = cell(col.type);
    const num = (s) => { const m = /-?[\d,]+(?:\.\d+)?/.exec(s.replace(/[₹]|Rs\.?|INR/gi, '')); return m ? Number(m[0].replace(/,/g, '')) : NaN; };
    let dir = 'unclear', amount = null;
    const debit = num(cell(col.debit)), credit = num(cell(col.credit));
    if (col.debit >= 0 && debit > 0) { dir = 'sent'; amount = debit; }
    else if (col.credit >= 0 && credit > 0) { dir = 'received'; amount = credit; }
    else if (col.amount >= 0) {
      const a = num(cell(col.amount));
      if (Number.isFinite(a) && a !== 0) {
        amount = Math.abs(a);
        if (/debit|\bdr\b|paid|sent|withdraw|out/i.test(kind)) dir = 'sent';
        else if (/credit|\bcr\b|received|deposit|in\b/i.test(kind)) dir = 'received';
        else if (/^(paid to|sent to|payment to)/i.test(details)) dir = 'sent';
        else if (/^received from/i.test(details)) dir = 'received';
        else if (a < 0) dir = 'sent';
      }
    }
    if (!amount) { stats.unclear++; continue; }
    if (dir === 'received') { stats.received++; continue; }
    if (dir === 'unclear') { stats.unclear++; continue; }
    const status = cell(col.status);
    if (col.status >= 0 && status && !/^(success|successful|complete|completed|paid|settled|processed|ok|done)$/i.test(status)) { stats.failed++; continue; }
    const payee = (payeeOf(details) || details.replace(/^(paid to|sent to|payment to)\s*/i, '')).slice(0, 100) || 'UPI payment';
    const ids = col.ids.map(cell).filter((x) => /^[A-Za-z0-9]{8,}$/.test(x));
    rows.push({ date: d.iso, time: timeOf(dateText), amount: Math.round(amount * 100) / 100, payee, primary: ids[0] || '', ids: ids.map(normId) });
    stats.sent++;
  }
  return { rows, stats, app };
}

// ---- Duplicate keys, category hints ------------------------------------------------------------------------------
// Each payment gets keys that say "this is the same payment". A transaction number is the best key. When a row has none,
// date + amount + payee + "which one of the identical ones that day" is used, so two real ₹20 chai payments both stay.
export function withKeys(rows) {
  const seen = new Map();
  return rows.map((r, i) => {
    const base = `fp:${r.date}|${Math.round(r.amount * 100)}|${r.payee.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30)}`;
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    const fp = `${base}|${n}`; // also saved for rows that have a transaction number, so a later CSV without numbers still matches
    return { ...r, id: `r${i + 1}`, fp, keys: r.ids.length ? r.ids.map((x) => `tx:${x}`) : [fp] };
  });
}

const HINTS = [
  ['Medical', /pharm|medic|medico|chemist|hospital|clinic|apollo|1mg|diagnos|dental|lab\b|health/i],
  ['Vegetable', /vegetable|vegetables|sabzi|sabji|fruit|fruits|veggie/i],
  ['Grocery', /grocer|kirana|provision|supermarket|super market|mart\b|bigbasket|dmart|blinkit|zepto|instamart|jiomart|general store|departmental|ratnadeep|reliance fresh|more retail/i],
  ['School Fee', /school|vidyalaya|convent|college|university/i],
  ['Tuition Fee', /tuition|coaching|academy|classes|institute|learning/i],
  ['Clothes', /cloth|garment|textile|fashion|apparel|boutique|tailor|myntra|ajio|trends/i],
  ['Rent', /\brent\b|landlord|housing society|maintenance/i],
];
export const suggestCategory = (payee) => HINTS.find(([, re]) => re.test(payee))?.[0] || 'Other';
export const IMPORT_CATEGORIES = EXPENSE_TYPES.filter((t) => t !== 'Loan'); // a loan payment needs a loan chosen, so it is added by hand