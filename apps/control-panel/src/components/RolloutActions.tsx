'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export interface EnvironmentOption {
  id: string;
  name: string;
}

/** Promote / abort / undo buttons — dispatch the manual-deploy workflow. */
export default function RolloutActions({
  environments,
  canTrigger,
}: {
  environments: EnvironmentOption[];
  canTrigger: boolean;
}): React.JSX.Element | null {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  if (!canTrigger) return null;

  const act = async (
    environment: EnvironmentOption,
    action: 'promote' | 'abort' | 'undo',
  ): Promise<void> => {
    setBusy(`${environment.id}:${action}`);
    setError('');
    try {
      const response = await fetch('/api/deployments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ environmentId: environment.id, action }),
      });
      const payload: { error?: string } = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error ?? `failed to ${action}`);
        return;
      }
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="card">
      <h2>Rollout actions</h2>
      <div className="row">
        {environments.map((environment) => (
          <span key={environment.id} className="row" style={{ gap: 6 }}>
            <strong>{environment.name}:</strong>
            {(['promote', 'abort', 'undo'] as const).map((action) => (
              <button
                key={action}
                type="button"
                className={action === 'abort' ? 'danger' : 'secondary'}
                disabled={busy !== null}
                onClick={() => void act(environment, action)}
              >
                {busy === `${environment.id}:${action}` ? '…' : action}
              </button>
            ))}
          </span>
        ))}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
