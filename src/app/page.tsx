import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';

export default async function Home() {
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect('/users');
  }

  redirect('/login');
}
