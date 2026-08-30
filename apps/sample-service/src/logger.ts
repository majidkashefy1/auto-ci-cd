/** Minimal structured JSON logger (one object per line on stdout). */

import type { LogLevel } from './config';

const LEVEL_WEIGHT: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export type LogMeta = Record<string, unknown>;

export interface Logger {
  debug(message: string, meta?: LogMeta): void;
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
  child(meta: LogMeta): Logger;
}

export function createLogger(level: LogLevel, base: LogMeta = {}): Logger {
  const threshold = LEVEL_WEIGHT[level];

  function write(logLevel: LogLevel, message: string, meta?: LogMeta): void {
    if (LEVEL_WEIGHT[logLevel] < threshold) return;
    const entry = JSON.stringify({
      ts: new Date().toISOString(),
      level: logLevel,
      message,
      ...base,
      ...meta,
    });
    process.stdout.write(`${entry}\n`);
  }

  return {
    debug: (message, meta) => write('debug', message, meta),
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
    child: (extra) => createLogger(level, { ...base, ...extra }),
  };
}
