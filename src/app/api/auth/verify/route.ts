import { createHash } from 'node:crypto';
import { connection, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  await connection();

  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json(
        { message: 'Отсутствует токен подтверждения' },
        { status: 400 },
      );
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');

    const user = await prisma.user.findUnique({
      where: {
        verificationTokenHash: tokenHash,
      },
    });

    if (!user) {
      return NextResponse.json(
        { message: 'Ссылка недействительна или уже использована' },
        { status: 400 },
      );
    }

    if (
      !user.verificationTokenExpiresAt ||
      user.verificationTokenExpiresAt < new Date()
    ) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          verificationTokenHash: null,
          verificationTokenExpiresAt: null,
        },
      });

      return NextResponse.json(
        { message: 'Срок действия ссылки истёк' },
        { status: 400 },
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
        status: 'ACTIVE',
        verificationTokenHash: null,
        verificationTokenExpiresAt: null,
      },
    });

    return NextResponse.json({
      message: 'Email успешно подтверждён! Теперь вы можете войти.',
    });
  } catch (error) {
    console.error('Email verification error:', error);

    return NextResponse.json(
      { message: 'Не удалось подтвердить email' },
      { status: 500 },
    );
  }
}
