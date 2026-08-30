/** Prometheus metrics exposed on /metrics — consumed by Prometheus ServiceMonitor. */

import client from 'prom-client';

export const registry = new client.Registry();

const LABELS = ['method', 'route', 'status'];

export const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: LABELS,
  buckets: [0.01, 0.025, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 2, 5],
  registers: [registry],
});

export const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: LABELS,
  registers: [registry],
});

let defaultMetricsStarted = false;

/**
 * Start collecting Node.js default metrics (GC, event loop, heap...).
 * Kept out of module scope so tests can skip it and avoid open handles.
 */
export function startDefaultMetrics(): void {
  if (defaultMetricsStarted) return;
  client.collectDefaultMetrics({ register: registry, prefix: 'sample_service_' });
  defaultMetricsStarted = true;
}

/** Record a finished HTTP request (called from the metrics middleware). */
export function observeRequest(
  route: string,
  method: string,
  status: number,
  seconds: number,
): void {
  const labels = { method, route, status: String(status) };
  httpRequestsTotal.inc(labels);
  httpRequestDuration.observe(labels, seconds);
}

/** Render the registry in Prometheus text exposition format. */
export async function renderMetrics(): Promise<string> {
  return registry.metrics();
}

export const metricsContentType = registry.contentType;
