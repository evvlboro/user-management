export const instant = false;

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import UsersTable from './users-table';
import LogoutButton from './logout-button';

export default async function UsersPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect('/login');
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      lastLoginAt: true,
    },
    orderBy: {
      lastLoginAt: 'desc',
    },
  });

  return (
    <main className="min-h-screen bg-slate-100 p-4 sm:p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Управление пользователями
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Вы вошли как {currentUser.name}
            </p>
          </div>

          <LogoutButton />
        </div>

        <UsersTable users={users} />
      </div>
    </main>
  );
}
