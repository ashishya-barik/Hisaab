// Sample data only. Replace with MongoDB queries when the app becomes dynamic.
import { pad, todayISO } from './format';
import { monthlyDates } from './dates';

export const TODAY = todayISO(); // today's date; later this comes from the server

// "Payment method" = how it was paid. "Payment type" = what it was for.
export const PAYMENT_METHODS = ['Cash', 'UPI', 'NEFT', 'Card', 'Other'];
export const EXPENSE_TYPES = ['Loan', 'Tuition Fee', 'School Fee', 'Rent', 'Medical', 'Grocery', 'Vegetable', 'Clothes', 'Accessories', 'Other'];
export const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'Amazon Pay', 'WhatsApp Pay', 'Other'];
export const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Punjab National Bank', 'Bank of Baroda', 'Kotak Mahindra Bank', 'Canara Bank', 'Union Bank', 'IDBI Bank', 'Other'];
export const LOAN_TYPES = ['Home loan', 'Vehicle loan', 'Personal loan', 'Mobile / gadget', 'Appliance', 'Credit card', 'Other'];
// Extra field shown after the loan type
export const LOAN_NAME_LABEL = {
  'Home loan': 'Property name', 'Vehicle loan': 'Vehicle name', 'Personal loan': 'Loan purpose or lender',
  'Mobile / gadget': 'Mobile / gadget name', 'Appliance': 'Appliance name', 'Credit card': 'Card name', 'Other': 'Loan name',
};

function sampleExpenses() {
  const items = [['Groceries', 'UPI', 'Grocery'], ['Vegetables and milk', 'Cash', 'Vegetable'], ['Petrol', 'UPI', 'Other'], ['House rent', 'NEFT', 'Rent'],
    ['Electricity bill', 'UPI', 'Other'], ['Tea and snacks', 'Cash', 'Other'], ['Medicine', 'Card', 'Medical'], ['Mobile recharge', 'UPI', 'Other'],
    ['School fees', 'NEFT', 'School Fee'], ['Gift for family', 'Other', 'Other']];
  const out = [];
  let id = 1;
  const add = (date, amount, [remarks, method, category]) => out.push({ id: `x${id++}`, date, amount, method, category, remarks, extra: {} });
  // Jan to Nov
  for (let m = 1; m <= 11; m++) {
    for (let i = 0; i < 16; i++) {
      const day = 1 + ((i * 7 + m * 3) % 28);
      const item = items[(i + m) % items.length];
      add(`2026-${pad(m)}-${pad(day)}`, item[0] === 'House rent' ? 3500 : 250 + ((i * 137 + m * 89) % 12) * 80, item);
    }
  }
  // December: 11,000 of normal expenses
  [[1, 3500, 3], [2, 1450, 0], [3, 180, 5], [4, 600, 2], [5, 320, 1], [7, 1250, 4], [8, 299, 7], [9, 1800, 8],
    [10, 451, 6], [11, 500, 2], [12, 250, 1], [13, 180, 5], [14, 160, 5], [14, 60, 1]]
    .forEach(([d, amount, k]) => add(`2026-12-${pad(d)}`, amount, items[k]));
  return out;
}

// Loan instalments already paid, recorded as expenses with Payment type "Loan"
function sampleLoanPayments(loans) {
  let id = 1;
  return loans.flatMap((l) => {
    let left = l.total;
    return monthlyDates(l.start, l.end, l.dueDay).filter((d) => d <= TODAY).map((date) => {
      const amount = Math.min(l.amount, left);
      left -= amount;
      return { id: `lp${id++}`, date, amount, method: 'UPI', category: 'Loan', remarks: l.name, loanId: l.id, extra: {} };
    });
  });
}

function sampleExtras() {
  const out = [];
  let id = 1;
  const add = (date, amount, remarks) => out.push({ id: `i${id++}`, date, amount, remarks });
  for (let m = 1; m <= 11; m++) {
    add(`2026-${pad(m)}-08`, 1000 + (m % 4) * 250, 'Overtime');
    add(`2026-${pad(m)}-21`, 800 + (m % 3) * 300, 'Extra duty');
  }
  add('2026-12-01', 1000, 'Overtime');
  add('2026-12-02', 1200, 'Overtime');
  add('2026-12-06', 1500, 'Sunday duty');
  add('2026-12-11', 800, 'Overtime');
  add('2026-12-13', 700, 'Extra duty');
  return out;
}

export const initialState = () => {
  const loans = [
    { id: 'l1', type: 'Vehicle loan', name: 'Honda Shine', total: 60000, amount: 2500, remarks: 'Bike', dueDay: 5, start: '2026-02-01', end: '2028-01-31' },
    { id: 'l2', type: 'Mobile / gadget', name: 'Samsung M34', total: 18000, amount: 1500, remarks: 'Phone', dueDay: 10, start: '2026-06-01', end: '2027-05-31' },
    { id: 'l3', type: 'Appliance', name: 'LG 7 kg washing machine', total: 24000, amount: 2000, remarks: 'Home', dueDay: 20, start: '2026-09-01', end: '2027-08-31' },
    { id: 'l4', type: 'Personal loan', name: 'Laptop purchase', total: 21600, amount: 1800, remarks: 'Laptop', dueDay: 7, start: '2025-09-01', end: '2026-08-31' },
  ];
  return {
    expenses: [...sampleExpenses(), ...sampleLoanPayments(loans)],
    // Only the income type chosen in Settings counts; the other one is switched off.
    sources: [
      { id: 's1', kind: 'salary', name: 'Fixed salary', amount: 20000, payDay: 1, start: '2026-01-01', end: '' },
      { id: 's2', kind: 'daily', name: 'Daily wages', amount: 700, start: '2026-01-01', end: '' },
    ],
    extras: sampleExtras(),
    loans,
  };
};

export const sampleCustomers = [
  { id: 'c1', name: 'Ravi Kumar', email: 'ravi@example.com', joined: '2026-01-04', active: true },
  { id: 'c2', name: 'Sunita Sharma', email: 'sunita@example.com', joined: '2026-05-19', active: true },
  { id: 'c3', name: 'Imran Shaikh', email: 'imran@example.com', joined: '2026-09-02', active: false },
  { id: 'c4', name: 'Priya Nair', email: 'priya@example.com', joined: '2026-12-03', active: true },
  { id: 'c5', name: 'Deepak Yadav', email: 'deepak@example.com', joined: '2026-12-11', active: true },
];