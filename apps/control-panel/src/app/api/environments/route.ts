import { NextRequest, NextResponse } from 'next/server';
import { canManageEnvironments, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function GET(): Promise<NextResponse> {
  const environments = await prisma.environment.findMany({ orderBy: { name: 'asc' } });
  return NextResponse.json({ environments });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getSession();
  if (!canManageEnvironments(user)) {
    return NextResponse.json({ error: 'admin role required' }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const data = body as Record<string, unknown> | null;
  const name = asString(data?.['name']);
  const namespace = asString(data?.['namespace']);
  const registryRepo = asString(data?.['registryRepo']);

  if (!name || !namespace || !registryRepo) {
    return NextResponse.json(
      { error: 'name, namespace and registryRepo are required' },
      { status: 400 },
    );
  }
  if (!/^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/.test(namespace)) {
    return NextResponse.json({ error: 'namespace is not a valid k8s name' }, { status: 400 });
  }
  if (!/^[a-z0-9/-]+\/[a-z0-9._/-]+$/.test(registryRepo)) {
    return NextResponse.json({ error: 'registryRepo must look like owner/repo' }, { status: 400 });
  }

  const created = await prisma.environment.create({
    data: {
      name,
      namespace,
      registryRepo,
      ingressHost: asString(data?.['ingressHost']) || null,
      kubeContext: asString(data?.['kubeContext']) || null,
      deployWorkflow: asString(data?.['deployWorkflow']) || 'manual-deploy.yml',
      canaryEnabled: data?.['canaryEnabled'] === true,
    },
  });
  await prisma.auditLog.create({
    data: {
      actor: user!.email,
      action: 'environment.create',
      target: created.name,
      metadata: JSON.stringify(created),
    },
  });
  return NextResponse.json({ environment: created }, { status: 201 });
}
