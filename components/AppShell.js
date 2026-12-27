'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, ReceiptText, HandCoins, Landmark, Scale, ChartColumn, Users, Settings, Ellipsis, LogOut, Plus, PanelLeftClose, PanelLeftOpen, ChevronDown } from 'lucide-react';
import { InstallButton } from './Install';
import Logo from './Logo';
import Avatar from './Avatar';
import ThemeSwitch from './ThemeSwitch';
import { Sheet } from './ui';
import { ExpenseForm } from './forms';
import { useStore } from '@/lib/store';
import { showSuccess } from '@/lib/alert';

const ICONS = { dashboard: LayoutDashboard, expenses: ReceiptText, income: HandCoins, loan: Landmark, balance: Scale, reports: ChartColumn, admin: LayoutDashboard, users: Users, settings: Settings };
const Icon = ({ name, size = 20 }) => { const C = ICONS[name]; return <C size={size} strokeWidth={1.75} aria-hidden="true" />; };

const CUSTOMER = [['dashboard', 'Dashboard'], ['expenses', 'Expenses'], ['income', 'Income'], ['loan', 'Loan'], ['balance', 'Balance'], ['reports', 'Reports']];
const ADMIN = [['admin', 'Dashboard'], ['users', 'Users']];
const SETTINGS = ['settings', 'Settings'];
const SETTINGS_MENU = [['settings/profile', 'Profile'], ['settings/application', 'Application Settings']]; // super admin submenu

export default function AppShell({ children }) {
  const path = usePathname();
  const router = useRouter();
  const { profile, role, impersonator, signOut, exitImpersonation } = useStore();
  const [sheet, setSheet] = useState(null);
  const [collapsed, setCollapsed] = useState(false); // desktop sidebar: icons only when true
  const [today, setToday] = useState('');
  const isAdmin = role === 'admin';
  const roleName = isAdmin ? 'Super admin' : 'Customer';
  const nav = [...(isAdmin ? ADMIN : CUSTOMER), SETTINGS];

  useEffect(() => {
    try { setCollapsed(localStorage.getItem('hisaab-sidebar') === '1'); } catch (e) {}
    setToday(new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
    // "Signed in successfully" / "Account created" message set by the login and register pages
    try {
      const raw = sessionStorage.getItem('hisaab-flash');
      if (raw) { sessionStorage.removeItem('hisaab-flash'); const m = JSON.parse(raw); showSuccess(m.title, m.text); }
    } catch (e) {}
  }, []);

  const toggleSidebar = () => setCollapsed((c) => {
    try { localStorage.setItem('hisaab-sidebar', c ? '0' : '1'); } catch (e) {}
    return !c;
  });

  // The super admin only has the Users and Settings modules
  useEffect(() => {
    if (isAdmin && !['/admin', '/users'].includes(path) && !path.startsWith('/settings')) router.replace('/admin');
  }, [isAdmin, path, router]);

  const link = ([key, label], close) => (
    <Link key={key} href={`/${key}`} onClick={close} title={label} aria-current={path === `/${key}` || (key === 'settings' && path.startsWith('/settings/')) ? 'page' : undefined}>
      <Icon name={key} /><span>{label}</span>
    </Link>
  );
  // Super admin: Settings opens a submenu (Profile, Application Settings) while you are inside it
  const inSettings = path.startsWith('/settings');
  const settingsMenu = (
    <div key="settings" className={inSettings ? 'nav-group open' : 'nav-group'}>
      <Link href="/settings/profile" title="Settings" aria-current={inSettings ? 'page' : undefined} aria-expanded={inSettings}>
        <Icon name="settings" /><span>Settings</span><ChevronDown className="chev" size={16} aria-hidden="true" />
      </Link>
      {inSettings && (
        <div className="sub-nav">
          {SETTINGS_MENU.map(([key, label]) => (
            <Link key={key} href={`/${key}`} aria-current={path === `/${key}` ? 'page' : undefined}><span>{label}</span></Link>
          ))}
        </div>
      )}
    </div>
  );
  const moreButton = <button type="button" onClick={() => setSheet('more')}><Ellipsis size={20} strokeWidth={1.75} aria-hidden="true" /><span>More</span></button>;
  const SidebarIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className={collapsed ? 'shell collapsed' : 'shell'}>
      <aside className="side">
        <Logo light tagline />
        <nav aria-label="Main">{nav.map((n) => (isAdmin && n === SETTINGS ? settingsMenu : link(n)))}</nav>
        <Link href="/settings" className="user" title={profile.name}>
          <Avatar profile={profile} />
          <span><strong>{profile.name}</strong><small>{roleName}</small></span>
        </Link>
      </aside>

      <div className="content">
        {/* Phone header */}
        <header className="top">
          <Logo light />
          <div className="top-right">
            <ThemeSwitch />
            <span className="who">{roleName}</span>
            <Link href="/settings" aria-label="Settings and profile"><Avatar profile={profile} size={34} /></Link>
          </div>
        </header>

        {/* Desktop top bar */}
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-square" onClick={toggleSidebar} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              <SidebarIcon size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <ThemeSwitch />
          </div>
          <div className="topbar-right">
            {today && <span className="topbar-date">{today}</span>}
            <span className="chip">{roleName}</span>
            <InstallButton variant="bar" />
            <button type="button" className="logout-btn" onClick={signOut}><LogOut size={17} strokeWidth={1.75} aria-hidden="true" />Sign out</button>
          </div>
        </header>

        <main>
          {impersonator && (
            <div className="banner" role="status">
              <span>You are viewing <strong>{profile.name}</strong>’s account as {impersonator.name}.</span>
              <button type="button" className="chip-btn" onClick={exitImpersonation}>Back to super admin</button>
            </div>
          )}
          {children}
        </main>
      </div>

      <nav className="bottom" aria-label="Main">
        {isAdmin ? (
          <>{link(ADMIN[0])}{link(ADMIN[1])}{link(SETTINGS)}{moreButton}</>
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
          <InstallButton variant="sheet" />
          <button type="button" className="btn ghost" onClick={signOut}>Sign out</button>
        </Sheet>
      )}
    </div>
  );
}