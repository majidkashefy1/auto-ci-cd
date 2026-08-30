/** Unit tests: pure logic + supertest against the app with a stubbed DB. */
'use strict';

const shared = require('./jest.shared.config.cjs');

/** @type {import('jest').Config} */
module.exports = {
  ...shared,
  displayName: 'unit',
  testMatch: ['<rootDir>/tests/unit/**/*.test.ts'],
};
