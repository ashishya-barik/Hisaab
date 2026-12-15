# PaisaTrack (static sample)

Next.js app for daily expenses, income, EMIs and balance. Sample data only, no database yet.

## Run
    npm install
    npm run dev     # http://localhost:3000

Sign in with empty fields. Pick "Super admin" on the sign-in screen for the admin panel.

## Where things are
- app/            screens (login, register, dashboard, expenses, income, emi, balance, reports, admin)
- components/     layout, forms, chart, Logo.js (dummy logo)
- lib/calc.js     all money calculations
- lib/data.js     sample data; TODAY is fixed at 2026-12-14
- lib/store.js    in-memory store, to be replaced by API routes + MongoDB
- app/globals.css colours (three themes to choose from)

## Calculation rules
- Balance = income received - expenses - EMIs whose date has passed.
- Salary counts on its salary day. Daily wage counts every day except the weekly off.
- Do not add an EMI again as an expense.
- "Annual" means January to December.
- Active EMI: today is between start and finish date.
