# GitHub setup

## 1. Secrets (Settings → Secrets and variables → Actions)

| Secret                | Value                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `DOCKERHUB_USERNAME`  | Docker Hub username                                                                              |
| `DOCKERHUB_TOKEN`     | Docker Hub access token (Read/Write)                                                             |
| `SONAR_HOST_URL`      | SonarQube server URL (e.g. https://sonarcloud.io or self-hosted)                                 |
| `SONAR_TOKEN`         | SonarQube token with "Execute Analysis" permission                                               |
| `KUBE_CONFIG_STAGING` | **base64-encoded** kubeconfig for the staging cluster (`base64 -w0 ~/.kube/config`)              |
| `KUBE_CONFIG_PROD`    | base64-encoded kubeconfig for the production cluster                                             |
| `STAGING_URL`         | Public base URL of staging (e.g. https://sample-service.staging.example.com) used by smoke tests |

Panel runtime env vars (set where the panel runs — not repo secrets):
`AUTH_SECRET` (32+ chars), `PANEL_DATABASE_URL`, `GITHUB_TOKEN` (PAT with `repo` + `workflow`),
`GITHUB_OWNER`, `GITHUB_REPO`, optional `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `DEFAULT_REGISTRY_REPO` for seeding.

## 2. Branch protection (main)

Settings → Branches → Add rule for `main`:

- ✅ Require a pull request before merging
- ✅ Required approvals: 1 (CODEOWNERS auto-requests review)
- ✅ Dismiss stale approvals on new commits
- ✅ Require status checks to pass: `Lint & typecheck`, `Unit tests`,
  `Integration tests`, `Security scanning`, `Code quality (SonarQube gate)`, `Analyze (javascript-typescript)`
- ✅ Require branches to be up to date before merging
- ✅ Require linear history (optional)
- ❌ Allow force pushes / deletions

Or apply via CLI (needs `gh` + admin):

```bash
gh api repos/majidkashefy1/auto-ci-cd/branches/main/protection -X PUT --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "Lint & typecheck", "Unit tests", "Integration tests",
      "Security scanning", "Code quality (SonarQube gate)",
      "Analyze (javascript-typescript)"
    ]
  },
  "required_pull_request_reviews": {
    "required_approving_review_count": 1,
    "dismiss_stale_reviews": true
  },
  "enforce_admins": false,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
```

## 3. SonarQube project

1. Create project with key `auto-ci-cd` (matches `sonar-project.properties`).
2. Enable "Quality Gate should fail the analysis" (default gate: <80% coverage etc. — adjust to taste).
3. Store `SONAR_TOKEN` + `SONAR_HOST_URL` secrets.

## 4. Environments (optional but recommended)

Settings → Environments → create `staging` and `production`.
Add reviewers/approvals to `production` so a human gates the canary step.

## 5. Cluster prerequisites

Each cluster needs:

- ingress-nginx (for Ingress resources)
- monitoring stack: `scripts/install-monitoring.sh` (Prometheus, Grafana, Argo Rollouts, alerts, dashboards)
- namespace secret: `kubectl -n auto-cicd-staging create secret generic sample-service-db --from-literal=DATABASE_URL='postgres://...'`
  (same for `auto-cicd-production`)
- the user in each kubeconfig needs permission to create namespaces and manage workloads.
