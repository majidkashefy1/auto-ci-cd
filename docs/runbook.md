# Runbook

## Watch a canary rollout

```bash
kubectl -n auto-cicd-production argo rollouts get rollout sample-service --watch
# or without the plugin:
kubectl -n auto-cicd-production rollout status rollout.argoproj.io/sample-service
```

The panel (Rollouts page) shows the same state live: phase, weight, step, ready replicas.

## Manual rollback

```bash
# Preferred: shift traffic back to the stable ReplicaSet immediately
kubectl-argo-rollouts abort sample-service -n auto-cicd-production

# Full undo to the previous revision template
kubectl-argo-rollouts undo sample-service -n auto-cicd-production
```

Or press **abort** / **undo** on the panel Rollouts page (dispatches the
`manual-deploy.yml` workflow with the matching action).

## Rollout stuck in "Paused"

- Analysis: `kubectl -n auto-cicd-production describe analysistemplate canary-health`
  and check `AnalysisRun` objects:
  `kubectl -n auto-cicd-production get analysisruns | tail`
- Manual promote when metrics are actually fine:
  `kubectl-argo-rollouts promote sample-service -n auto-cicd-production`

## Simulating a bad canary (verify auto-rollback)

1. Deploy an image built with failure flags by setting the ConfigMap values
   (`deploy/k8s/base/configmap.yaml`): `FORCE_ERRORS: '0.5'` or `FORCED_LATENCY_MS: '2000'`,
   then apply the production overlay. (Better: change the code and let CI build it.)
2. Watch the canary AnalysisRuns fail twice → the rollout aborts → traffic returns
   to stable. Grafana's "Canary vs Stable" dashboard visualises the spike.
3. Generate load against staging to produce traffic for the metrics:
   `hey -z 5m -c 10 https://sample-service.staging.example.com/api/items`

## SonarQube gate failing on PR

- Check the Sonar job log for the report URL; usually failing conditions are
  coverage on new code or new security hotspots.
- Fix the code, or adjust the Quality Gate in SonarQube if thresholds are wrong.
- The `sonar` job needs `SONAR_HOST_URL` + `SONAR_TOKEN` secrets.

## Integration tests fail locally

- They require Postgres: `docker compose up -d postgres`
- The suite prints the exact command if the DB is unreachable.

## `prisma generate` hangs / engine download fails

Prisma downloads engines from `binaries.prisma.sh`, which is unreachable from
some networks. Point it at a mirror first:

```bash
export PRISMA_ENGINES_MIRROR=https://registry.npmmirror.com/-/binary/prisma
npx prisma generate --schema=apps/control-panel/prisma/schema.prisma
```

## Image push rejected by Docker Hub

- Check `DOCKERHUB_USERNAME` / `DOCKERHUB_TOKEN` secrets; the token needs Read/Write.
- The repository is created automatically on first push if the namespace exists.

## Emergency: stop all deploys

- Disable the `Main CD` workflow (Actions → Main CD → ⋯ → Disable workflow) —
  PRs and manual dispatches are unaffected.
