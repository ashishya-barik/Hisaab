export const pad = (n) => String(n).padStart(2, '0');
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Currencies offered in Settings. Only the symbol, number style and decimal places change; amounts are not converted.
export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian rupee', locale: 'en-IN', decimals: 2 },
  { code: 'USD', symbol: '$', name: 'US dollar', locale: 'en-US', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British pound', locale: 'en-GB', decimals: 2 },
  { code: 'AED', symbol: 'AED ', name: 'UAE dirham', locale: 'en-AE', decimals: 2 },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi riyal', locale: 'en-US', decimals: 2 },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian dollar', locale: 'en-CA', decimals: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian dollar', locale: 'en-AU', decimals: 2 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore dollar', locale: 'en-SG', decimals: 2 },
  { code: 'JPY', symbol: '¥', name: 'Japanese yen', locale: 'ja-JP', decimals: 0 },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi taka', locale: 'en-IN', decimals: 2 },
  { code: 'NPR', symbol: 'Rs ', name: 'Nepalese rupee', locale: 'en-IN', decimals: 2 },
];
let active = CURRENCIES[0];
export const setActiveCurrency = (code) => { active = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0]; };
export const currencySymbol = () => active.symbol.trim();
// Decimal places allowed in amount fields: the chosen currency's, or the one named by code (used by the server)
export const currencyLocale = () => active.locale; // number style (comma grouping) of the chosen currency
export const currencyDecimals = (code) => (code ? CURRENCIES.find((c) => c.code === code) : active)?.decimals ?? 2;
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