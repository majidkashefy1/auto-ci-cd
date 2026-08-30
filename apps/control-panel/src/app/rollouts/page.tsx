import { canTriggerDeployments, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { listRollouts, type RolloutStatus } from '@/lib/k8s';
import RolloutActions from '@/components/RolloutActions';

export const dynamic = 'force-dynamic';

function phaseClass(phase: string): string {
  if (phase === 'Healthy') return 'ok';
  if (phase === 'Paused' || phase === 'PausedByPolicy') return 'warn';
  return phase === 'Unknown' ? 'warn' : 'bad';
}

export default async function RolloutsPage(): Promise<React.JSX.Element> {
  const user = await getSession();
  const environments = await prisma.environment.findMany({ orderBy: { name: 'asc' } });

  const results = await Promise.all(
    environments.map(async (environment) => {
      try {
        const rollouts: RolloutStatus[] = await listRollouts(environment.namespace);
        return { environment, rollouts, error: null as string | null };
      } catch (error) {
        return {
          environment,
          rollouts: [] as RolloutStatus[],
          error: error instanceof Error ? error.message : 'failed to read cluster',
        };
      }
    }),
  );

  return (
    <>
      <h1>Rollouts (live)</h1>
      <RolloutActions
        environments={environments.map((environment) => ({
          id: environment.id,
          name: environment.name,
        }))}
        canTrigger={canTriggerDeployments(user)}
      />
      {results.map(({ environment, rollouts, error }) => (
        <div className="card" key={environment.id}>
          <h2>{environment.name}</h2>
          <p className="muted">
            namespace <code>{environment.namespace}</code>
          </p>
          {error ? (
            <p className="error">Cannot read cluster: {error}</p>
          ) : rollouts.length === 0 ? (
            <p className="muted">No rollouts found in this namespace.</p>
          ) : (
            rollouts.map((rollout) => (
              <div key={rollout.name}>
                <p>
                  <strong>{rollout.name}</strong>{' '}
                  <span className={`pill ${phaseClass(rollout.phase)}`}>{rollout.phase}</span>{' '}
                  <span className="muted">
                    weight {rollout.currentWeight}% · step {rollout.currentStepIndex}/
                    {rollout.totalSteps} · ready {rollout.readyReplicas}/{rollout.replicas}
                  </span>
                </p>
              </div>
            ))
          )}
        </div>
      ))}
    </>
  );
}
