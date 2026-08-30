import { NextRequest, NextResponse } from 'next/server';
import { canTriggerDeployments, getSession } from '@/lib/auth';
import { dispatchDeploy, isDeployAction, isValidImageTag } from '@/lib/github';
import { prisma } from '@/lib/prisma';

export async function GET(): Promise<NextResponse> {
  const deployments = await prisma.deployment.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { environment: { select: { name: true } } },
  });
  return NextResponse.json({ deployments });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getSession();
  if (!canTriggerDeployments(user)) {
    return NextResponse.json({ error: 'developer or admin role required' }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const data = body as Record<string, unknown> | null;
  const environmentId = typeof data?.['environmentId'] === 'string' ? data['environmentId'] : '';
  const action = data?.['action'];
  const imageTag = typeof data?.['imageTag'] === 'string' ? data['imageTag'].trim() : '';

  if (!isDeployAction(action)) {
    return NextResponse.json(
      { error: 'action must be one of deploy, promote, abort, undo' },
      { status: 400 },
    );
  }
  if (action === 'deploy' && !isValidImageTag(imageTag)) {
    return NextResponse.json({ error: 'a valid imageTag is required for deploy' }, { status: 400 });
  }

  const environment = await prisma.environment.findUnique({ where: { id: environmentId } });
  if (!environment) {
    return NextResponse.json({ error: 'environment not found' }, { status: 404 });
  }
  if (action !== 'deploy' && !environment.canaryEnabled) {
    return NextResponse.json(
      { error: 'rollout actions require a canary-enabled environment' },
      { status: 400 },
    );
  }

  try {
    await dispatchDeploy({
      environment: environment.name,
      imageTag: imageTag || undefined,
      action,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'failed to trigger workflow' },
      { status: 502 },
    );
  }

  const deployment = await prisma.deployment.create({
    data: {
      environmentId: environment.id,
      action,
      imageTag: imageTag || null,
      status: 'dispatched',
      triggeredBy: user!.email,
    },
  });
  await prisma.auditLog.create({
    data: {
      actor: user!.email,
      action: `deployment.${action}`,
      target: environment.name,
      metadata: JSON.stringify({ imageTag, deploymentId: deployment.id }),
    },
  });
  return NextResponse.json({ deployment }, { status: 201 });
}
