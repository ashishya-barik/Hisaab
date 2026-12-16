export const pad = (n) => String(n).padStart(2, '0');
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Currencies offered in Settings. Only the symbol and number style change; amounts are not converted.
export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian rupee', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'US dollar', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE' },
  { code: 'GBP', symbol: '£', name: 'British pound', locale: 'en-GB' },
  { code: 'AED', symbol: 'AED ', name: 'UAE dirham', locale: 'en-AE' },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi riyal', locale: 'en-US' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian dollar', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$', name: 'Australian dollar', locale: 'en-AU' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore dollar', locale: 'en-SG' },
  { code: 'JPY', symbol: '¥', name: 'Japanese yen', locale: 'ja-JP' },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi taka', locale: 'en-IN' },
  { code: 'NPR', symbol: 'Rs ', name: 'Nepalese rupee', locale: 'en-IN' },
];
let active = CURRENCIES[0];
export const setActiveCurrency = (code) => { active = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0]; };
export const currencySymbol = () => active.symbol.trim();
export const money = (n) => {
  const r = Math.round(n);
  return (r < 0 ? '−' : '') + active.symbol + Math.abs(r).toLocaleString(active.locale);
};
export const inr = money; // old name kept so existing imports keep working

export const expenseDetail = (x) => {
  const e = x.extra || {};
  return [e.app, e.bank, e.txnId && `Txn ${e.txnId}`, e.ref && `Ref ${e.ref}`, e.last4 && `Card •••• ${e.last4}`].filter(Boolean).join(' · ');
};
export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const niceDate = (s) => `${+s.slice(8)} ${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
