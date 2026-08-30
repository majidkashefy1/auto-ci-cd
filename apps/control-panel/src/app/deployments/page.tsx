import { getSession, canTriggerDeployments } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import DeployForm from '@/components/DeployForm';

export const dynamic = 'force-dynamic';

export default async function DeploymentsPage(): Promise<React.JSX.Element> {
  const user = await getSession();
  const [environments, deployments] = await Promise.all([
    prisma.environment.findMany({ orderBy: { name: 'asc' } }),
    prisma.deployment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { environment: { select: { name: true } } },
    }),
  ]);

  return (
    <>
      <h1>Deployments</h1>
      <DeployForm
        environments={environments.map((environment) => ({
          id: environment.id,
          name: environment.name,
        }))}
        canTrigger={canTriggerDeployments(user)}
      />
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Environment</th>
              <th>Action</th>
              <th>Image tag</th>
              <th>Triggered by</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {deployments.map((deployment) => (
              <tr key={deployment.id}>
                <td>{deployment.createdAt.toISOString().replace('T', ' ').slice(0, 16)}</td>
                <td>{deployment.environment.name}</td>
                <td>{deployment.action}</td>
                <td>{deployment.imageTag ?? '—'}</td>
                <td>{deployment.triggeredBy}</td>
                <td>
                  <span className={deployment.status === 'dispatched' ? 'pill ok' : 'pill warn'}>
                    {deployment.status}
                  </span>
                </td>
              </tr>
            ))}
            {deployments.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  Nothing deployed yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
