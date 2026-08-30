#!/usr/bin/env pwsh
# Bootstrap a local kind cluster with everything the production overlay needs:
#   kind + ingress-nginx + Argo Rollouts + kube-prometheus-stack (Prometheus/Grafana)
# Usage: ./scripts/bootstrap-local-cluster.ps1
# Requires: Docker Desktop running, kubectl, kind, helm
$ErrorActionPreference = 'Stop'

$Cluster = if ($env:KIND_CLUSTER) { $env:KIND_CLUSTER } else { 'auto-cicd' }
$MonitoringNs = 'monitoring'

Write-Host "==> Creating kind cluster '$Cluster'"
kind get clusters | Out-Null
$exists = kind get clusters 2>$null | Where-Object { $_ -eq $Cluster }
if (-not $exists) {
  @"
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
  - role: control-plane
    extraPortMappings:
      - containerPort: 80
        hostPort: 8080
      - containerPort: 443
        hostPort: 8443
"@ | Set-Content -Path "$env:TEMP\kind-config.yaml"
  kind create cluster --name $Cluster --config "$env:TEMP\kind-config.yaml"
}

Write-Host '==> Installing ingress-nginx'
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml
kubectl -n ingress-nginx rollout status deployment/ingress-nginx-controller --timeout=300s

Write-Host '==> Installing monitoring stack + Argo Rollouts (scripts/install-monitoring.sh in WSL/Git-Bash)'
bash (Join-Path $PSScriptRoot 'install-monitoring.sh')

Write-Host '==> Creating app namespaces + placeholder DB secret'
kubectl create namespace auto-cicd-staging --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace auto-cicd-production --dry-run=client -o yaml | kubectl apply -f -
kubectl -n auto-cicd-staging create secret generic sample-service-db `
  --from-literal=DATABASE_URL='postgres://app:app@postgres.auto-cicd-staging.svc:5432/appdb' `
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n auto-cicd-production create secret generic sample-service-db `
  --from-literal=DATABASE_URL='postgres://app:app@postgres.auto-cicd-production.svc:5432/appdb' `
  --dry-run=client -o yaml | kubectl apply -f -

Write-Host '==> Done.'
Write-Host 'Grafana:      kubectl -n monitoring port-forward svc/kube-prometheus-stack-grafana 3300:80'
Write-Host 'Prometheus:   kubectl -n monitoring port-forward svc/kube-prometheus-stack-kube-prometheus-prometheus 9090:9090'
Write-Host 'Load a staging image with: docker build -f apps/sample-service/Dockerfile -t <dockerhub-user>/sample-service:dev . && docker push ...'
