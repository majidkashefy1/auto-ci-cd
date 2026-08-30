#!/usr/bin/env bash
# Install the monitoring stack on a cluster:
#   1. kube-prometheus-stack (Prometheus, Grafana, Alertmanager, kube-state-metrics)
#   2. sample-service alert rules
#   3. sample-service Grafana dashboards (ConfigMaps picked up by the sidecar)
#   4. Argo Rollouts controller (required by the production overlay)
set -euo pipefail

MONITORING_NS="${MONITORING_NS:-monitoring}"
RELEASE="${RELEASE:-kube-prometheus-stack}"
CHART_VERSION="${CHART_VERSION:-67.10.0}"
ROLLOUTS_VERSION="${ROLLOUTS_VERSION:-v1.7.4}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"

helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo add argo https://argoproj.github.io/argo-helm
helm repo update

kubectl create namespace "$MONITORING_NS" --dry-run=client -o yaml | kubectl apply -f -

echo "==> Installing kube-prometheus-stack ${CHART_VERSION}"
helm upgrade --install "$RELEASE" prometheus-community/kube-prometheus-stack \
  --namespace "$MONITORING_NS" \
  --version "$CHART_VERSION" \
  -f "$HERE/monitoring/kube-prometheus-stack.values.yaml"

echo "==> Installing Argo Rollouts controller ${ROLLOUTS_VERSION}"
helm upgrade --install argo-rollouts argo/argo-rollouts \
  --namespace argo-rollouts --create-namespace \
  --version "$ROLLOUTS_VERSION" \
  --set controller.replicas=1

echo "==> Applying alert rules"
kubectl apply -f "$HERE/monitoring/prometheusrule-alerts.yaml"

echo "==> Publishing Grafana dashboards"
kubectl -n "$MONITORING_NS" create configmap sample-service-dashboards \
  --from-file="$HERE/monitoring/grafana/dashboards/" \
  --dry-run=client -o yaml \
  | kubectl label --local -f - grafana_dashboard=1 -o yaml \
  | kubectl apply -f -

echo "==> Done. Get the Grafana admin password:"
echo "    kubectl -n $MONITORING_NS get secret $RELEASE-grafana -o jsonpath='{.data.admin-password}' | base64 -d"
echo "    kubectl -n $MONITORING_NS port-forward svc/$RELEASE-grafana 3300:80"
