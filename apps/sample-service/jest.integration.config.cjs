/** Integration tests: real Postgres (docker compose) + real app + real pool. */
'use strict';

const shared = require('./jest.shared.config.cjs');

/** @type {import('jest').Config} */
module.exports = {
  ...shared,
  displayName: 'integration',
  testMatch: ['<rootDir>/tests/integration/**/*.test.ts'],
  globalSetup: '<rootDir>/tests/integration/global-setup.cjs',
};
