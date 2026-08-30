import { loadConfig } from '../../src/config';

describe('loadConfig', () => {
  it('falls back to sensible defaults with an empty environment', () => {
    const config = loadConfig({});
    expect(config.port).toBe(3000);
    expect(config.logLevel).toBe('info');
    expect(config.databaseUrl).toBe('postgres://app:app@localhost:5432/appdb');
    expect(config.appVersion).toBe('dev');
    expect(config.gitSha).toBe('unknown');
    expect(config.environment).toBe('local');
    expect(config.forceErrors).toBe(0);
    expect(config.forcedLatencyMs).toBe(0);
    expect(config.shutdownGraceMs).toBe(10_000);
  });

  it('reads values from the environment', () => {
    const config = loadConfig({
      PORT: '8080',
      LOG_LEVEL: 'debug',
      DATABASE_URL: 'postgres://prod/db',
      APP_VERSION: '1.2.3',
      GIT_SHA: 'abc1234',
      APP_ENV: 'staging',
      FORCED_LATENCY_MS: '250',
      SHUTDOWN_GRACE_MS: '5000',
    });
    expect(config.port).toBe(8080);
    expect(config.logLevel).toBe('debug');
    expect(config.databaseUrl).toBe('postgres://prod/db');
    expect(config.appVersion).toBe('1.2.3');
    expect(config.gitSha).toBe('abc1234');
    expect(config.environment).toBe('staging');
    expect(config.forcedLatencyMs).toBe(250);
    expect(config.shutdownGraceMs).toBe(5000);
  });

  it('falls back to info for unknown log levels', () => {
    expect(loadConfig({ LOG_LEVEL: 'verbose' }).logLevel).toBe('info');
  });

  it('clamps forceErrors into the 0..1 range', () => {
    expect(loadConfig({ FORCE_ERRORS: '0.5' }).forceErrors).toBe(0.5);
    expect(loadConfig({ FORCE_ERRORS: '5' }).forceErrors).toBe(1);
    expect(loadConfig({ FORCE_ERRORS: '-1' }).forceErrors).toBe(0);
    expect(loadConfig({ FORCE_ERRORS: 'NaN' }).forceErrors).toBe(0);
  });

  it('ignores garbage numbers', () => {
    expect(loadConfig({ PORT: 'not-a-port' }).port).toBe(3000);
    expect(loadConfig({ FORCED_LATENCY_MS: '-100' }).forcedLatencyMs).toBe(0);
  });
});
