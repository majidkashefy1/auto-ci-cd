import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import EnvironmentManager from '@/components/EnvironmentManager';

export const dynamic = 'force-dynamic';

export default async function EnvironmentsPage(): Promise<React.JSX.Element> {
  const user = await getSession();
  const environments = await prisma.environment.findMany({ orderBy: { name: 'asc' } });
  return (
    <>
      <h1>Environments &amp; server configs</h1>
      <EnvironmentManager
        isAdmin={user?.role === 'admin'}
        environments={environments.map((environment) => ({
          id: environment.id,
          name: environment.name,
          namespace: environment.namespace,
          registryRepo: environment.registryRepo,
          ingressHost: environment.ingressHost,
          kubeContext: environment.kubeContext,
          canaryEnabled: environment.canaryEnabled,
        }))}
      />
    </>
  );
}
