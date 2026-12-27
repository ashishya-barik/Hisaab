// Fixed lists used by the forms. A new account starts with no expenses, income or loans.
import { todayISO } from './format';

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

// Every new account starts empty. Replace this with a database load when expenses, income and loans are stored per user.
export const initialState = () => ({ expenses: [], sources: [], extras: [], loans: [] });