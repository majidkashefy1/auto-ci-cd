/** Smoke tests: black-box checks against a deployed environment (SMOKE_BASE_URL). */
'use strict';

const shared = require('./jest.shared.config.cjs');

/** @type {import('jest').Config} */
module.exports = {
  ...shared,
  displayName: 'smoke',
  testMatch: ['<rootDir>/tests/smoke/**/*.test.ts'],
  testTimeout: 30000,
};
