import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword } from '@/lib/password';
import { createSession } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json(
        { message: 'Введите email и пароль' },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json(
        { message: 'Неверный email или пароль' },
        { status: 401 },
      );
    }

    const isPasswordValid = await verifyPassword(password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: 'Неверный email или пароль' },
        { status: 401 },
      );
    }

    if (user.status === 'BLOCKED') {
      return NextResponse.json(
        { message: 'Ваш аккаунт заблокирован' },
        { status: 403 },
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
      },
    });

    await createSession(user.id);

    return NextResponse.json({
      message: 'Вход выполнен успешно',
    });
  } catch (error) {
    console.error('Login error:', error);

    return NextResponse.json(
      { message: 'Не удалось выполнить вход' },
      { status: 500 },
    );
  }
}
