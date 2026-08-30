'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export interface EnvironmentOption {
  id: string;
  name: string;
}

const ACTIONS = ['deploy', 'promote', 'abort', 'undo'] as const;

export default function DeployForm({
  environments,
  canTrigger,
}: {
  environments: EnvironmentOption[];
  canTrigger: boolean;
}): React.JSX.Element {
  const router = useRouter();
  const [environmentId, setEnvironmentId] = useState(environments[0]?.id ?? '');
  const [action, setAction] = useState<(typeof ACTIONS)[number]>('deploy');
  const [imageTag, setImageTag] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!canTrigger) {
    return <p className="muted">Your role is view-only; ask an admin or developer to deploy.</p>;
  }

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/deployments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ environmentId, action, imageTag }),
      });
      const payload: { error?: string } = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error ?? 'failed to trigger deployment');
        return;
      }
      setMessage(`Workflow dispatched (${action}). Check GitHub Actions for progress.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={(event) => void submit(event)}>
      <h2>Trigger deployment</h2>
      <div className="row">
        <label>
          Environment
          <select value={environmentId} onChange={(event) => setEnvironmentId(event.target.value)}>
            {environments.map((environment) => (
              <option key={environment.id} value={environment.id}>
                {environment.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Action
          <select
            value={action}
            onChange={(event) => setAction(event.target.value as typeof action)}
          >
            {ACTIONS.map((candidate) => (
              <option key={candidate} value={candidate}>
                {candidate}
              </option>
            ))}
          </select>
        </label>
        <label>
          Image tag (git sha or version)
          <input
            value={imageTag}
            onChange={(event) => setImageTag(event.target.value)}
            placeholder="e.g. 5696e69"
            disabled={action !== 'deploy'}
          />
        </label>
        <button type="submit" disabled={busy || environments.length === 0}>
          {busy ? 'Dispatching…' : 'Dispatch workflow'}
        </button>
      </div>
      {error ? <p className="error">{error}</p> : null}
      {message ? <p className="muted">{message}</p> : null}
    </form>
  );
}
