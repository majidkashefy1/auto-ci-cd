import { NextRequest, NextResponse } from 'next/server';
import { canManageEnvironments, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Params): Promise<NextResponse> {
  const user = await getSession();
  if (!canManageEnvironments(user)) {
    return NextResponse.json({ error: 'admin role required' }, { status: 403 });
  }
  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  const data = body as Record<string, unknown> | null;

  const updates: Record<string, unknown> = {};
  if (typeof data?.['ingressHost'] === 'string')
    updates['ingressHost'] = data['ingressHost'].trim() || null;
  if (typeof data?.['kubeContext'] === 'string')
    updates['kubeContext'] = data['kubeContext'].trim() || null;
  if (typeof data?.['deployWorkflow'] === 'string' && data['deployWorkflow'].trim()) {
    updates['deployWorkflow'] = data['deployWorkflow'].trim();
  }
  if (typeof data?.['canaryEnabled'] === 'boolean')
    updates['canaryEnabled'] = data['canaryEnabled'];
  if (typeof data?.['namespace'] === 'string' && data['namespace'].trim()) {
    updates['namespace'] = data['namespace'].trim();
  }
  if (typeof data?.['registryRepo'] === 'string' && data['registryRepo'].trim()) {
    updates['registryRepo'] = data['registryRepo'].trim();
  }

  try {
    const updated = await prisma.environment.update({ where: { id }, data: updates });
    await prisma.auditLog.create({
      data: {
        actor: user!.email,
        action: 'environment.update',
        target: updated.name,
        metadata: JSON.stringify(updates),
      },
    });
    return NextResponse.json({ environment: updated });
  } catch {
    return NextResponse.json({ error: 'environment not found' }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params): Promise<NextResponse> {
  const user = await getSession();
  if (!canManageEnvironments(user)) {
    return NextResponse.json({ error: 'admin role required' }, { status: 403 });
  }
  const { id } = await params;
  try {
    const deleted = await prisma.environment.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { actor: user!.email, action: 'environment.delete', target: deleted.name },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'environment not found' }, { status: 404 });
  }
}
