'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Logo from './Logo';
import ThemeSwitch from './ThemeSwitch';
import { Sheet } from './ui';
import { ExpenseForm } from './forms';

const PATHS = {
  dashboard: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  expenses: 'M4 7h16v12H4zM4 11h16M15 15h2',
  income: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  emi: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4',
  balance: 'M12 4v16M6 20h12M4 8h16M4 8l-2 6h6zM20 8l-2 6h6z',
  reports: 'M5 20V10M12 20V4M19 20v-7',
  admin: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 010 6M18 14c2 1 3 3 3 6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};
const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

const CUSTOMER = [['dashboard', 'Dashboard'], ['expenses', 'Expenses'], ['income', 'Income'], ['emi', 'EMI'], ['balance', 'Balance'], ['reports', 'Reports']];
const ADMIN = [['admin', 'Customers']];

export default function AppShell({ children }) {
  const path = usePathname();
  const [sheet, setSheet] = useState(null);
  const isAdmin = path.startsWith('/admin');
  const nav = isAdmin ? ADMIN : CUSTOMER;
  const link = ([key, label], close) => (
    <Link key={key} href={`/${key}`} onClick={close} aria-current={path === `/${key}` ? 'page' : undefined}>
      <Icon name={key} /><span>{label}</span>
    </Link>
  );
  return (
    <div className="shell">
      <aside className="side">
        <Logo light />
        <nav>{nav.map((n) => link(n))}</nav>
        <div className="side-foot">
          <ThemeSwitch />
          <Link href="/login">Sign out</Link>
        </div>
      </aside>

      <header className="top">
        <Logo light />
        <span className="who">{isAdmin ? 'Super admin' : 'Customer'}</span>
      </header>

      <main>{children}</main>

      <nav className="bottom" aria-label="Main">
        {isAdmin ? (
          <>{link(ADMIN[0])}<button type="button" onClick={() => setSheet('more')}><Icon name="more" /><span>More</span></button></>
        ) : (
          <>
            {link(CUSTOMER[0])}
            {link(CUSTOMER[1])}
            <button type="button" className="fab" aria-label="Add expense" onClick={() => setSheet('add')}>+</button>
            {link(CUSTOMER[4])}
            <button type="button" onClick={() => setSheet('more')}><Icon name="more" /><span>More</span></button>
          </>
        )}
      </nav>

      {sheet === 'add' && <Sheet title="Add expense" onClose={() => setSheet(null)}><ExpenseForm onDone={() => setSheet(null)} /></Sheet>}
      {sheet === 'more' && (
        <Sheet title="More" onClose={() => setSheet(null)}>
          {!isAdmin && <div className="more-links">{[CUSTOMER[2], CUSTOMER[3], CUSTOMER[5]].map((n) => link(n, () => setSheet(null)))}</div>}
          <ThemeSwitch />
          <Link href="/login" className="btn ghost">Sign out</Link>
        </Sheet>
      )}
    </div>
  );
}
