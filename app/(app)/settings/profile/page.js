import { redirect } from 'next/navigation';
import SettingsView from '@/components/SettingsView';
import { getSession } from '@/lib/auth';

// Super admin: profile, appearance and change password
export default async function Page() {
  const session = await getSession();
  if (session?.user.role !== 'admin') redirect('/settings');
  return <SettingsView section="profile" />;
}