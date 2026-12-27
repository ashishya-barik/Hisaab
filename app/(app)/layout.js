import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import { StoreProvider } from '@/lib/store';
import { getSession } from '@/lib/auth';
import { loadData } from '@/lib/records';

// Every page inside (app) needs a signed-in user
export default async function Layout({ children }) {
  const session = await getSession();
  if (!session) redirect('/login');
  // The customer's own expenses, income and loans (a super admin has none)
  const data = session.user.role === 'customer' ? await loadData(session.user.id) : undefined;
  return (
    <StoreProvider user={session.user} impersonator={session.impersonator} initialData={data}>
      <AppShell>{children}</AppShell>
    </StoreProvider>
  );
}