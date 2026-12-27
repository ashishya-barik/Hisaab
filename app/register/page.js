import { redirect } from 'next/navigation';
import AuthForm from '@/components/AuthForm';
import { getSession, homeFor } from '@/lib/auth';

export default async function Page() {
  const session = await getSession();
  if (session) redirect(homeFor(session)); // already signed in
  return <AuthForm mode="register" />;
}