import { createHash, randomBytes } from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { Prisma } from '@/generated/prisma/client';
import { hashPassword } from '@/lib/password';
import { sendVerificationEmail } from '@/lib/email';
import { getUniqIdValue } from '@/lib/get-uniq-id-value';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || !email || !password) {
      return NextResponse.json(
        { message: 'Заполните все поля' },
        { status: 400 },
      );
    }

    if (name.length > 100) {
      return NextResponse.json(
        { message: 'Имя слишком длинное' },
        { status: 400 },
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { message: 'Некорректный email' },
        { status: 400 },
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: 'Пользователь с таким email уже существует' },
        { status: 409 },
      );
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        id: getUniqIdValue(),
        name,
        email,
        password: hashedPassword,
        verificationTokenHash: tokenHash,
        verificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    after(async () => {
      try {
        await sendVerificationEmail(user.email, token);
      } catch (error) {
        console.error('Verification email error:', error);
      }
    });

    return NextResponse.json(
      {
        message:
          'Регистрация прошла успешно. Проверьте почту для подтверждения email.',
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        { message: 'Пользователь с таким email уже существует' },
        { status: 409 },
      );
    }

    console.error('Registration error:', error);

    return NextResponse.json(
      { message: 'Не удалось выполнить регистрацию' },
      { status: 500 },
    );
  }
}
