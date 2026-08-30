/** Application configuration loaded from environment variables. */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface AppConfig {
  port: number;
  logLevel: LogLevel;
  databaseUrl: string;
  appVersion: string;
  gitSha: string;
  environment: string;
  /** Fraction (0..1) of /api requests that fail with 500 — used to demo bad canaries. */
  forceErrors: number;
  /** Extra latency added to every /api request in milliseconds — used to demo bad canaries. */
  forcedLatencyMs: number;
  shutdownGraceMs: number;
}

const LOG_LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error'];

function toInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(1, value);
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const logLevel = LOG_LEVELS.find((candidate) => candidate === env['LOG_LEVEL']) ?? 'info';
  return {
    port: toInt(env['PORT'], 3000),
    logLevel,
    databaseUrl: env['DATABASE_URL'] ?? 'postgres://app:app@localhost:5432/appdb',
    appVersion: env['APP_VERSION'] ?? 'dev',
    gitSha: env['GIT_SHA'] ?? 'unknown',
    environment: env['APP_ENV'] ?? 'local',
    forceErrors: clamp01(Number.parseFloat(env['FORCE_ERRORS'] ?? '0')),
    forcedLatencyMs: Math.max(0, toInt(env['FORCED_LATENCY_MS'], 0)),
    shutdownGraceMs: Math.max(1000, toInt(env['SHUTDOWN_GRACE_MS'], 10_000)),
  };
}

export const config: AppConfig = loadConfig();
