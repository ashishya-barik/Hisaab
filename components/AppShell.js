'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, ReceiptText, HandCoins, CalendarClock, Scale, ChartColumn, Users, Settings, Ellipsis, LogOut, Plus } from 'lucide-react';
import Logo from './Logo';
import Avatar from './Avatar';
import ThemeSwitch from './ThemeSwitch';
import { Sheet } from './ui';
import { ExpenseForm } from './forms';
import { useStore } from '@/lib/store';

const ICONS = { dashboard: LayoutDashboard, expenses: ReceiptText, income: HandCoins, emi: CalendarClock, balance: Scale, reports: ChartColumn, admin: Users, settings: Settings };
const Icon = ({ name, size = 20 }) => { const C = ICONS[name]; return <C size={size} strokeWidth={1.75} aria-hidden="true" />; };

const CUSTOMER = [['dashboard', 'Dashboard'], ['expenses', 'Expenses'], ['income', 'Income'], ['emi', 'EMI'], ['balance', 'Balance'], ['reports', 'Reports']];
const ADMIN = [['admin', 'Customers']];
const SETTINGS = ['settings', 'Settings'];

export default function AppShell({ children }) {
  const path = usePathname();
  const { profile, role } = useStore();
  const [sheet, setSheet] = useState(null);
  const isAdmin = role === 'admin' || path.startsWith('/admin');
  const roleName = isAdmin ? 'Super admin' : 'Customer';
  const nav = [...(isAdmin ? ADMIN : CUSTOMER), SETTINGS];
  const link = ([key, label], close) => (
    <Link key={key} href={`/${key}`} onClick={close} aria-current={path === `/${key}` ? 'page' : undefined}>
      <Icon name={key} /><span>{label}</span>
    </Link>
  );
  const moreButton = <button type="button" onClick={() => setSheet('more')}><Ellipsis size={20} strokeWidth={1.75} aria-hidden="true" /><span>More</span></button>;
  return (
    <div className="shell">
      <aside className="side">
        <Logo light />
        <nav aria-label="Main">{nav.map((n) => link(n))}</nav>
        <div className="side-foot">
          <ThemeSwitch />
          <Link href="/login" className="signout"><LogOut size={18} strokeWidth={1.75} aria-hidden="true" />Sign out</Link>
        </div>
        <Link href="/settings" className="user">
          <Avatar profile={profile} />
          <span><strong>{profile.name}</strong><small>{roleName}</small></span>
        </Link>
      </aside>

      <header className="top">
        <Logo light />
        <div className="top-right">
          <span className="who">{roleName}</span>
          <Link href="/settings" aria-label="Settings and profile"><Avatar profile={profile} size={34} /></Link>
        </div>
      </header>

      <main>{children}</main>

      <nav className="bottom" aria-label="Main">
        {isAdmin ? (
          <>{link(ADMIN[0])}{link(SETTINGS)}{moreButton}</>
        ) : (
          <>
            {link(CUSTOMER[0])}
            {link(CUSTOMER[1])}
            <button type="button" className="fab" aria-label="Add expense" onClick={() => setSheet('add')}><Plus size={28} strokeWidth={2} aria-hidden="true" /></button>
            {link(CUSTOMER[4])}
            {moreButton}
          </>
        )}
      </nav>

      {sheet === 'add' && <Sheet title="Add expense" onClose={() => setSheet(null)}><ExpenseForm onDone={() => setSheet(null)} /></Sheet>}
      {sheet === 'more' && (
        <Sheet title="More" onClose={() => setSheet(null)}>
          {!isAdmin && <div className="more-links">{[CUSTOMER[2], CUSTOMER[3], CUSTOMER[5], SETTINGS].map((n) => link(n, () => setSheet(null)))}</div>}
          <ThemeSwitch />
          <Link href="/login" className="btn ghost">Sign out</Link>
        </Sheet>
      )}
    </div>
  );
}
