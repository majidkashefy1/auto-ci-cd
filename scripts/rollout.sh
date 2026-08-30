#!/usr/bin/env bash
# Quick helpers around the production rollout.
# Usage:
#   ./scripts/rollout.sh status    - show current canary status
#   ./scripts/rollout.sh promote   - advance to the next canary step
#   ./scripts/rollout.sh abort     - shift 100% traffic back to stable (rollback)
#   ./scripts/rollout.sh undo      - revert to the previous revision
set -euo pipefail

NAMESPACE="${NAMESPACE:-auto-cicd-production}"
ROLLOUT="${ROLLOUT:-sample-service}"
ACTION="${1:-status}"

command -v kubectl-argo-rollouts >/dev/null 2>&1 || {
  echo "kubectl-argo-rollouts plugin is required: https://argoproj.github.io/argo-rollouts/installation/" >&2
  exit 1
}

case "$ACTION" in
  status) kubectl-argo-rollouts get rollout "$ROLLOUT" -n "$NAMESPACE" ;;
  promote) kubectl-argo-rollouts promote "$ROLLOUT" -n "$NAMESPACE" ;;
  abort) kubectl-argo-rollouts abort "$ROLLOUT" -n "$NAMESPACE" ;;
  undo) kubectl-argo-rollouts undo "$ROLLOUT" -n "$NAMESPACE" ;;
  *) echo "unknown action: $ACTION" >&2; exit 1 ;;
esac
