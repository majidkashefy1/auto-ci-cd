import { NextResponse } from 'next/server';
import { canManageEnvironments, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(): Promise<NextResponse> {
  const user = await getSession();
  if (!canManageEnvironments(user)) {
    return NextResponse.json({ error: 'admin role required' }, { status: 403 });
  }
  const entries = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return NextResponse.json({ entries });
}
