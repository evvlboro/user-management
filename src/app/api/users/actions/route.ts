import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, deleteSession } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json(
        { message: 'Необходимо войти в аккаунт' },
        { status: 401 },
      );
    }

    const body = await request.json();
    const { action, userIds } = body;

    const allowedActions = ['block', 'unblock', 'delete', 'deleteUnverified'];

    if (!allowedActions.includes(action)) {
      return NextResponse.json(
        { message: 'Неизвестное действие' },
        { status: 400 },
      );
    }

    if (
      action !== 'deleteUnverified' &&
      (!Array.isArray(userIds) ||
        userIds.length === 0 ||
        !userIds.every((id) => typeof id === 'string'))
    ) {
      return NextResponse.json(
        { message: 'Выберите пользователей' },
        { status: 400 },
      );
    }

    if (action === 'block') {
      const usersToBlock = await prisma.user.findMany({
        where: {
          id: { in: userIds },
          status: { not: 'BLOCKED' },
        },
        select: {
          id: true,
          status: true,
        },
      });

      await prisma.$transaction(
        usersToBlock.map((user) =>
          prisma.user.update({
            where: { id: user.id },
            data: {
              previousStatus: user.status,
              status: 'BLOCKED',
            },
          }),
        ),
      );
    }

    if (action === 'unblock') {
      const usersToUnblock = await prisma.user.findMany({
        where: {
          id: { in: userIds },
          status: 'BLOCKED',
        },
        select: {
          id: true,
          previousStatus: true,
        },
      });

      await prisma.$transaction(
        usersToUnblock.map((user) =>
          prisma.user.update({
            where: { id: user.id },
            data: {
              status: user.previousStatus ?? 'ACTIVE',
              previousStatus: null,
            },
          }),
        ),
      );
    }

    if (action === 'delete') {
      await prisma.user.deleteMany({
        where: { id: { in: userIds } },
      });
    }

    if (action === 'deleteUnverified') {
      await prisma.user.deleteMany({
        where: { status: 'UNVERIFIED' },
      });
    }

    const currentUserAffected =
      action === 'deleteUnverified'
        ? currentUser.status === 'UNVERIFIED'
        : userIds.includes(currentUser.id) &&
          (action === 'block' || action === 'delete');

    if (currentUserAffected) {
      await deleteSession();
    }

    return NextResponse.json({
      message: 'Действие успешно выполнено',
      currentUserAffected,
    });
  } catch (error) {
    console.error('User action error:', error);

    return NextResponse.json(
      { message: 'Не удалось выполнить действие' },
      { status: 500 },
    );
  }
}
