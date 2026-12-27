import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import { StoreProvider } from '@/lib/store';
import { getSession } from '@/lib/auth';

// Every page inside (app) needs a signed-in user
export default async function Layout({ children }) {
  const session = await getSession();
  if (!session) redirect('/login');
  return (
    <StoreProvider user={session.user} impersonator={session.impersonator}>
      <AppShell>{children}</AppShell>
    </StoreProvider>
  );
}