# Architecture

```
┌────────────┐   PR    ┌──────────────────────────────────────────────┐
│ Developer  ├────────►│ PR CI (required checks)                      │
└─────┬──────┘         │ lint · typecheck · unit · integration        │
      │ review & merge │ security: gitleaks · Trivy · npm audit       │
      ▼                │ quality: SonarQube gate · CodeQL             │
   main branch         └──────────────────────────────────────────────┘
      │ all green
      ▼
┌──────────────────────────────────────────────┐
│ Main CD                                      │
│ 1. multi-stage docker build (distroless)     │
│ 2. push → Docker Hub (+ Trivy scan, SBOM)    │
│ 3. deploy STAGING (kustomize overlay)        │
│ 4. automated SMOKE TESTS against staging URL │
│ 5. canary deploy PRODUCTION (Argo Rollouts)  │
└──────────────────────────────────────────────┘
      │
      ▼
┌──────────────────────────────────────────────┐
│ Kubernetes (production)                      │
│ Rollout steps: 10% → 5m → 15% → 25% → 50%    │
│ Background AnalysisTemplate every 1m:        │
│   error-rate · p95 latency · CPU · memory    │
│ 2 consecutive breaches → pause + ABORT →     │
│ traffic shifts back to stable (auto-rollback)│
└──────────────────────────────────────────────┘
      │ metrics
      ▼
┌──────────────────────────────────────────────┐
│ Monitoring (kube-prometheus-stack)           │
│ Prometheus + Grafana dashboards + alerts:    │
│ error rate, latency, CPU, memory, restarts   │
└──────────────────────────────────────────────┘

Control panel (apps/control-panel):
  login (RBAC admin/developer/viewer)
  · manage environment/server configs
  · trigger deploys (GitHub workflow_dispatch → manual-deploy.yml)
  · live rollout status (read-only k8s API) + promote/abort/undo
  · audit log
```

## Monorepo layout

| Path                             | Purpose                                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| `apps/sample-service`            | Demo Express API: `/api/*`, `/healthz`, `/readyz`, `/metrics`, chaos endpoints for rollback demos |
| `apps/control-panel`             | Next.js deploy panel (auth, configs, deploys, rollouts, audit)                                    |
| `packages/config`                | Shared ESLint / Prettier / TypeScript config                                                      |
| `deploy/k8s/base`                | ConfigMap + ServiceMonitor shared by all environments                                             |
| `deploy/k8s/overlays/staging`    | Deployment + Service + Ingress (1 replica)                                                        |
| `deploy/k8s/overlays/production` | Argo Rollouts canary + stable/canary Services + AnalysisTemplate + HPA + Ingress                  |
| `monitoring/`                    | kube-prometheus-stack values, alert rules, Grafana dashboards                                     |
| `.github/workflows/`             | `pr-ci.yml`, `main-cd.yml`, `codeql.yml`, `manual-deploy.yml`                                     |
| `scripts/`                       | Cluster bootstrap, monitoring install, rollout helpers                                            |

## Canary auto-rollback contract

| Metric      | Source series (canary)                                               | Success condition |
| ----------- | -------------------------------------------------------------------- | ----------------- |
| Error rate  | `http_requests_total{service="sample-service-canary",status=~"5.."}` | ≤ 1%              |
| p95 latency | `http_request_duration_seconds_bucket`                               | ≤ 300 ms          |
| CPU         | `container_cpu_usage_seconds_total` ÷ requests                       | ≤ 80%             |
| Memory      | `container_memory_working_set_bytes` ÷ limits                        | ≤ 85%             |

- `interval: 1m`, `failureLimit: 2` — two consecutive failures on any metric abort the rollout.
- Canary pods are matched via the `role=canary` label through `kube_pod_labels`
  (kube-state-metrics allow-lists pod labels — see `monitoring/kube-prometheus-stack.values.yaml`).

## Deploy trigger path (panel → cluster)

1. Panel POSTs to `POST /api/deployments` (RBAC checked, image tag validated).
2. Panel calls GitHub `workflow_dispatch` on `manual-deploy.yml` (Octokit).
3. The workflow pins the image tag via `kustomize edit set image`, applies the overlay,
   waits for `kubectl rollout status`.
4. `promote` / `abort` / `undo` actions run `kubectl-argo-rollouts` inside the workflow.
   The panel itself is read-only against the cluster.
