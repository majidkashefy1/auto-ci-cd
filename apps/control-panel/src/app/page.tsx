import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function OverviewPage(): Promise<React.JSX.Element> {
  const user = await getSession();
  const [environments, recentDeployments, deploymentCount] = await Promise.all([
    prisma.environment.findMany({ orderBy: { name: 'asc' } }),
    prisma.deployment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: { environment: { select: { name: true } } },
    }),
    prisma.deployment.count(),
  ]);

  return (
    <>
      <h1>Overview</h1>
      <p className="muted">
        Signed in as {user?.email} ({user?.role})
      </p>

      <div className="grid">
        {environments.map((environment) => (
          <div className="card" key={environment.id}>
            <h2>{environment.name}</h2>
            <p className="muted">
              namespace: <code>{environment.namespace}</code>
            </p>
            <p className="muted">
              registry: <code>{environment.registryRepo}</code>
            </p>
            <p>
              {environment.canaryEnabled ? (
                <span className="pill ok">canary enabled</span>
              ) : (
                <span className="pill warn">rolling update</span>
              )}{' '}
              {environment.ingressHost ? (
                <span className="muted">· {environment.ingressHost}</span>
              ) : null}
            </p>
          </div>
        ))}
        {environments.length === 0 ? (
          <div className="card">
            <p className="muted">
              No environments configured yet — add one under Environments (admin).
            </p>
          </div>
        ) : null}
      </div>

      <h2>Recent deployments ({deploymentCount} total)</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Environment</th>
              <th>Action</th>
              <th>Image tag</th>
              <th>By</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {recentDeployments.map((deployment) => (
              <tr key={deployment.id}>
                <td>{deployment.createdAt.toISOString().replace('T', ' ').slice(0, 16)}</td>
                <td>{deployment.environment.name}</td>
                <td>{deployment.action}</td>
                <td>{deployment.imageTag ?? '—'}</td>
                <td>{deployment.triggeredBy}</td>
                <td>
                  <span className="pill ok">{deployment.status}</span>
                </td>
              </tr>
            ))}
            {recentDeployments.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  No deployments triggered yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
