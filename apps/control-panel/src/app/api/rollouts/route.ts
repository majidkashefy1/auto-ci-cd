import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { listRollouts } from '@/lib/k8s';

const NAMESPACE_RE = /^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/;

export async function GET(request: NextRequest): Promise<NextResponse> {
  await getSession(); // middleware already enforces auth; keep session read for consistency
  const namespace = request.nextUrl.searchParams.get('namespace') ?? '';
  if (!NAMESPACE_RE.test(namespace)) {
    return NextResponse.json(
      { error: 'a valid namespace query param is required' },
      { status: 400 },
    );
  }
  try {
    const rollouts = await listRollouts(namespace);
    return NextResponse.json({ rollouts });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `failed to read rollouts: ${error.message}`
            : 'failed to read rollouts',
      },
      { status: 502 },
    );
  }
}
