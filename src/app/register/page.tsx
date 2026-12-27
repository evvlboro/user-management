'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { SubmitEvent } from 'react';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isEmailValid) {
      setMessage('Введите корректный адрес электронной почты');
      setIsSuccess(false);
      return;
    }

    setMessage('');
    setIsSuccess(false);
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      const data = await response.json();

      setMessage(data.message);
      setIsSuccess(response.ok);

      if (response.ok) {
        setName('');
        setEmail('');
        setPassword('');
      }
    } catch {
      setMessage('Не удалось связаться с сервером. Попробуйте позже.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-3 py-6 sm:px-4 sm:py-10">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-5 shadow-2xl sm:p-8 md:p-10">
        <div className="mb-7 text-center sm:mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Создать аккаунт
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Заполните данные для регистрации
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="name"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Имя
            </label>

            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ваше имя"
              autoComplete="name"
              required
              maxLength={100}
              className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Email
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="example@gmail.com"
              autoComplete="email"
              required
              className={`w-full min-w-0 rounded-lg border bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 sm:text-sm ${
                email.length === 0
                  ? 'border-slate-300 focus:border-blue-500 focus:ring-blue-500/10'
                  : isEmailValid
                    ? 'border-green-500 focus:border-green-500 focus:ring-green-500/10'
                    : 'border-red-500 focus:border-red-500 focus:ring-red-500/10'
              }`}
            />

            {email.length > 0 && !isEmailValid && (
              <p className="mt-2 text-sm text-red-600">
                Введите корректный адрес электронной почты
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Пароль
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Введите пароль"
              autoComplete="new-password"
              required
              className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !isEmailValid}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? 'Регистрация...' : 'Зарегистрироваться'}
          </button>
        </form>

        {message && (
          <div
            role="status"
            className={`mt-5 break-words rounded-lg border px-4 py-3 text-sm ${
              isSuccess
                ? 'border-green-200 bg-green-50 text-green-700'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {message}
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-5 text-center sm:mt-7 sm:pt-6">
          <p className="text-sm text-slate-500">
            Уже есть аккаунт?{' '}
            <Link
              href="/login"
              className="font-semibold text-blue-600 transition hover:text-blue-800 hover:underline"
            >
              Войти
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
