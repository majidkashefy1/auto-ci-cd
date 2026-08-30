import { NextRequest, NextResponse } from 'next/server';
import { authenticate, createSessionToken, setSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const body: unknown = await request.json().catch(() => null);
  const email =
    typeof (body as Record<string, unknown>)?.['email'] === 'string'
      ? ((body as Record<string, unknown>)['email'] as string)
      : '';
  const password =
    typeof (body as Record<string, unknown>)?.['password'] === 'string'
      ? ((body as Record<string, unknown>)['password'] as string)
      : '';
  if (!email || !password) {
    return NextResponse.json({ error: 'email and password are required' }, { status: 400 });
  }

  const user = await authenticate(email, password);
  if (!user) {
    return NextResponse.json({ error: 'invalid credentials' }, { status: 401 });
  }

  await setSessionCookie(await createSessionToken(user));
  await prisma.auditLog.create({
    data: { actor: user.email, action: 'login', target: 'panel' },
  });
  return NextResponse.json({ ok: true, user });
}
