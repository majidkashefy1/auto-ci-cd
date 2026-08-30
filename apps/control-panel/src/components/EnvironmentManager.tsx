'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export interface EnvironmentRow {
  id: string;
  name: string;
  namespace: string;
  registryRepo: string;
  ingressHost: string | null;
  kubeContext: string | null;
  canaryEnabled: boolean;
}

const EMPTY = { name: '', namespace: '', registryRepo: '', ingressHost: '', canaryEnabled: false };

export default function EnvironmentManager({
  environments,
  isAdmin,
}: {
  environments: EnvironmentRow[];
  isAdmin: boolean;
}): React.JSX.Element {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const create = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/environments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const payload: { error?: string } = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error ?? 'failed to create environment');
        return;
      }
      setForm(EMPTY);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string): Promise<void> => {
    setBusy(true);
    try {
      const response = await fetch(`/api/environments/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        const payload: { error?: string } = await response.json().catch(() => ({}));
        setError(payload.error ?? 'failed to delete environment');
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="card">
        <h2>Configured environments</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Namespace</th>
              <th>Registry repo</th>
              <th>Ingress host</th>
              <th>Canary</th>
              {isAdmin ? <th /> : null}
            </tr>
          </thead>
          <tbody>
            {environments.map((environment) => (
              <tr key={environment.id}>
                <td>{environment.name}</td>
                <td>
                  <code>{environment.namespace}</code>
                </td>
                <td>
                  <code>{environment.registryRepo}</code>
                </td>
                <td>{environment.ingressHost ?? '—'}</td>
                <td>{environment.canaryEnabled ? '✅' : '—'}</td>
                {isAdmin ? (
                  <td>
                    <button
                      type="button"
                      className="danger"
                      disabled={busy}
                      onClick={() => void remove(environment.id)}
                    >
                      Delete
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
            {environments.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  No environments yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {isAdmin ? (
        <form className="card stack" onSubmit={(event) => void create(event)}>
          <h2>Add environment / server config</h2>
          <div className="row">
            <label>
              Name
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="production"
                required
              />
            </label>
            <label>
              Kubernetes namespace
              <input
                value={form.namespace}
                onChange={(event) => setForm({ ...form, namespace: event.target.value })}
                placeholder="auto-cicd-production"
                required
              />
            </label>
            <label>
              Registry repo
              <input
                value={form.registryRepo}
                onChange={(event) => setForm({ ...form, registryRepo: event.target.value })}
                placeholder="owner/sample-service"
                required
              />
            </label>
            <label>
              Ingress host
              <input
                value={form.ingressHost}
                onChange={(event) => setForm({ ...form, ingressHost: event.target.value })}
                placeholder="app.example.com"
              />
            </label>
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={form.canaryEnabled}
                  onChange={(event) => setForm({ ...form, canaryEnabled: event.target.checked })}
                />{' '}
                canary (Argo Rollouts)
              </span>
            </label>
            <button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Add environment'}
            </button>
          </div>
          {error ? <p className="error">{error}</p> : null}
        </form>
      ) : (
        <p className="muted">Only admins can add or remove environments.</p>
      )}
    </>
  );
}
