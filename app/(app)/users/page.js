import { redirect } from 'next/navigation';
import UsersAdmin from '@/components/UsersAdmin';
import { getSession } from '@/lib/auth';

// Users module: super admin only
export default async function Page() {
  const session = await getSession();
  if (!session || session.user.role !== 'admin' || session.impersonator) redirect('/dashboard');
  return <UsersAdmin />;
}