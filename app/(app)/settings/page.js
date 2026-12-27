import { redirect } from 'next/navigation';
import SettingsView from '@/components/SettingsView';
import { getSession } from '@/lib/auth';

// Customers: profile, currency, income type, appearance and password. The super admin has two pages instead.
export default async function Page() {
  const session = await getSession();
  if (session?.user.role === 'admin') redirect('/settings/profile');
  return <SettingsView />;
}