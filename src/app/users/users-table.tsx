'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type User = {
  id: string;
  name: string;
  email: string;
  status: 'UNVERIFIED' | 'ACTIVE' | 'BLOCKED';
  lastLoginAt: Date | null;
};

type UsersTableProps = {
  users: User[];
};

type Action = 'block' | 'unblock' | 'delete' | 'deleteUnverified';

const actionTitles: Record<Action, string> = {
  block: 'Заблокировать пользователей',
  unblock: 'Разблокировать пользователей',
  delete: 'Удалить пользователей',
  deleteUnverified: 'Удалить неподтверждённых',
};

const actionDescriptions: Record<Action, string> = {
  block: 'Выбранные пользователи потеряют доступ к своим аккаунтам.',
  unblock:
    'Выбранные пользователи снова смогут пользоваться своими аккаунтами.',
  delete: 'Выбранные аккаунты будут удалены без возможности восстановления.',
  deleteUnverified:
    'Все аккаунты с неподтверждённой электронной почтой будут удалены без возможности восстановления.',
};

export default function UsersTable({ users }: UsersTableProps) {
  const router = useRouter();

  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [pendingAction, setPendingAction] = useState<Action | null>(null);

  const allSelected = users.length > 0 && selectedUsers.length === users.length;

  function toggleUser(userId: string) {
    setSelectedUsers((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );
  }

  function toggleAll() {
    setSelectedUsers(allSelected ? [] : users.map((user) => user.id));
  }

  async function performAction() {
    if (!pendingAction || isLoading) return;

    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/users/actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: pendingAction,
          userIds: selectedUsers,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Не удалось выполнить действие');
        setPendingAction(null);
        return;
      }

      if (data.currentUserAffected) {
        router.push('/login');
        router.refresh();
        return;
      }

      setSelectedUsers([]);
      setPendingAction(null);
      setMessage(data.message);
      router.refresh();
    } catch {
      setMessage('Не удалось связаться с сервером');
      setPendingAction(null);
    } finally {
      setIsLoading(false);
    }
  }

  function getStatusLabel(status: User['status']) {
    switch (status) {
      case 'ACTIVE':
        return 'Активен';
      case 'BLOCKED':
        return 'Заблокирован';
      case 'UNVERIFIED':
        return 'Не подтверждён';
    }
  }

  function getStatusStyle(status: User['status']) {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-700';
      case 'BLOCKED':
        return 'bg-red-100 text-red-700';
      case 'UNVERIFIED':
        return 'bg-amber-100 text-amber-700';
    }
  }

  const buttonStyle =
    'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40';

  function formatLastLogin(date: Date | null) {
    return date ? new Date(date).toLocaleString('ru-RU') : 'Ещё не входил';
  }

  return (
    <div className="w-full min-w-0">
      {/* Панель управления */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
          <button
            type="button"
            onClick={() => setPendingAction('block')}
            disabled={isLoading || selectedUsers.length === 0}
            title="Заблокировать выбранных пользователей"
            aria-label="Заблокировать выбранных пользователей"
            className="col-span-1 rounded-lg bg-red-600 px-2 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-sm"
          >
            <span className="sm:hidden">Блок.</span>
            <span className="hidden sm:inline">Заблокировать</span>
          </button>

          <button
            type="button"
            onClick={() => setPendingAction('unblock')}
            disabled={isLoading || selectedUsers.length === 0}
            title="Разблокировать выбранных пользователей"
            aria-label="Разблокировать выбранных пользователей"
            className={buttonStyle}
          >
            <span aria-hidden="true">🔓</span>
            <span className="sr-only">Разблокировать</span>
          </button>

          <button
            type="button"
            onClick={() => setPendingAction('delete')}
            disabled={isLoading || selectedUsers.length === 0}
            title="Удалить выбранных пользователей без возможности восстановления"
            aria-label="Удалить выбранных пользователей"
            className={buttonStyle}
          >
            <span aria-hidden="true">🗑</span>
            <span className="sr-only">Удалить</span>
          </button>

          <button
            type="button"
            onClick={() => setPendingAction('deleteUnverified')}
            disabled={isLoading}
            title="Удалить всех пользователей с неподтверждённой электронной почтой"
            aria-label="Удалить неподтверждённых пользователей"
            className={buttonStyle}
          >
            <span aria-hidden="true">🧹</span>
            <span className="sr-only">Удалить неподтверждённых</span>
          </button>
        </div>

        <p className="text-sm text-slate-500">
          Выбрано: {selectedUsers.length}
        </p>
      </div>

      {message && (
        <div
          role="status"
          className="mb-4 break-words rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700"
        >
          {message}
        </div>
      )}

      {/* Мобильный вид: карточки */}
      <div className="space-y-3 md:hidden">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleAll}
            aria-label="Выбрать всех пользователей"
            className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
          />
          <span className="text-sm font-medium text-slate-700">
            Выбрать всех пользователей
          </span>
        </div>

        {users.map((user) => {
          const isSelected = selectedUsers.includes(user.id);

          return (
            <div
              key={user.id}
              className={`rounded-xl border p-4 shadow-sm ${
                isSelected
                  ? 'border-blue-300 bg-blue-50'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleUser(user.id)}
                  aria-label={`Выбрать ${user.name}`}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-blue-600"
                />

                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold text-slate-900">
                    {user.name}
                  </p>

                  <p className="mt-1 break-all text-sm text-slate-600">
                    {user.email}
                  </p>

                  <div className="mt-3">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(user.status)}`}
                    >
                      {getStatusLabel(user.status)}
                    </span>
                  </div>

                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <p className="text-xs text-slate-500">Последний вход</p>
                    <p className="mt-1 text-sm text-slate-700">
                      {formatLastLogin(user.lastLoginAt)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {users.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
            Пользователей пока нет
          </div>
        )}
      </div>

      {/* Десктопный вид: таблица */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-12 px-6 py-4">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Выбрать всех пользователей"
                  className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                />
              </th>
              <th className="px-6 py-4">Имя</th>
              <th className="px-6 py-4">Email</th>
              <th className="px-6 py-4">Последний вход</th>
              <th className="px-6 py-4">Статус</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {users.map((user) => {
              const isSelected = selectedUsers.includes(user.id);

              return (
                <tr
                  key={user.id}
                  className={isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'}
                >
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleUser(user.id)}
                      aria-label={`Выбрать ${user.name}`}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                    />
                  </td>

                  <td className="px-6 py-4 font-medium text-slate-900">
                    {user.name}
                  </td>

                  <td className="px-6 py-4 text-slate-600">{user.email}</td>

                  <td className="px-6 py-4 text-slate-600">
                    {formatLastLogin(user.lastLoginAt)}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(user.status)}`}
                    >
                      {getStatusLabel(user.status)}
                    </span>
                  </td>
                </tr>
              );
            })}

            {users.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-10 text-center text-slate-500"
                >
                  Пользователей пока нет
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Окно подтверждения */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <h2
              id="dialog-title"
              className="text-lg font-bold text-slate-900 sm:text-xl"
            >
              {actionTitles[pendingAction]}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              {actionDescriptions[pendingAction]}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                disabled={isLoading}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                Отмена
              </button>

              <button
                type="button"
                onClick={performAction}
                disabled={isLoading}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {isLoading ? 'Выполняем...' : 'Подтвердить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
