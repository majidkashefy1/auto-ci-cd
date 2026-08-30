import { NextResponse } from 'next/server';
import { clearSessionCookie, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(): Promise<NextResponse> {
  const user = await getSession();
  if (user) {
    await prisma.auditLog.create({
      data: { actor: user.email, action: 'logout', target: 'panel' },
    });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
