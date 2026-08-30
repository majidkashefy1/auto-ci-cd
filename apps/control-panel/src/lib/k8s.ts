/**
 * Read-only Kubernetes access: live Argo Rollouts status for the panel.
 * The panel never writes to the cluster — promote/abort/undo go through the
 * manual-deploy GitHub Actions workflow instead (audited in the repo).
 */

import { KubeConfig, CustomObjectsApi } from '@kubernetes/client-node';

export interface RolloutStatus {
  name: string;
  namespace: string;
  replicas: number;
  readyReplicas: number;
  currentStepIndex: number;
  totalSteps: number;
  currentWeight: number;
  paused: boolean;
  phase: string;
}

interface RolloutRaw {
  metadata: { name: string; namespace: string };
  spec: {
    replicas?: number;
    strategy?: { canary?: { steps?: unknown[] } };
  };
  status?: {
    replicas?: number;
    readyReplicas?: number;
    currentStepIndex?: number;
    currentWeight?: number;
    conditions?: Array<{ type?: string; reason?: string }>;
  };
}

function loadClient(): CustomObjectsApi {
  const kubeConfig = new KubeConfig();
  kubeConfig.loadFromDefault(); // honours KUBECONFIG env, ~/.kube/config, or in-cluster
  return kubeConfig.makeApiClient(CustomObjectsApi);
}

/** List Argo Rollouts in a namespace and map them to panel-friendly shapes. */
export async function listRollouts(namespace: string): Promise<RolloutStatus[]> {
  const client = loadClient();
  const response = await client.listNamespacedCustomObject(
    'argoproj.io',
    'v1alpha1',
    namespace,
    'rollouts',
  );
  const body = response.body as { items?: RolloutRaw[] };
  const items = body.items ?? [];
  return items.map((item) => {
    const steps = item.spec.strategy?.canary?.steps ?? [];
    const conditions = item.status?.conditions ?? [];
    const progressing = conditions.find((condition) => condition.type === 'Progressing');
    const paused = progressing?.reason === 'RolloutPaused';
    let phase = progressing?.reason ?? 'Unknown';
    if (!paused && progressing?.reason === 'NewReplicaSetAvailable') phase = 'Healthy';
    if (paused) phase = 'Paused';
    return {
      name: item.metadata.name,
      namespace: item.metadata.namespace,
      replicas: item.spec.replicas ?? 0,
      readyReplicas: item.status?.readyReplicas ?? 0,
      currentStepIndex: item.status?.currentStepIndex ?? 0,
      totalSteps: steps.length,
      currentWeight: item.status?.currentWeight ?? 0,
      paused,
      phase,
    };
  });
}
