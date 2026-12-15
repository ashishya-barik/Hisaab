export const inr = (n) => (n < 0 ? '−₹' : '₹') + Math.abs(Math.round(n)).toLocaleString('en-IN');
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const expenseDetail = (x) => {
  const e = x.extra || {};
  return [e.app, e.bank, e.txnId && `Txn ${e.txnId}`, e.ref && `Ref ${e.ref}`, e.last4 && `Card •••• ${e.last4}`].filter(Boolean).join(' · ');
};
export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const pad = (n) => String(n).padStart(2, '0');
export const niceDate = (s) => `${+s.slice(8)} ${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
