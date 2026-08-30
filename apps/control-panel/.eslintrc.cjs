/** Control-panel ESLint config (shared monorepo rules). */
'use strict';

module.exports = {
  root: true,
  extends: [require.resolve('@auto-ci-cd/config/eslint.config.cjs')],
  rules: {
    // Next.js rewrites env access directly on process.env in server code
    'security/detect-object-injection': 'off',
    // our k8s-name regexes use bounded quantifiers ({0,61}) — linear time, safe
    'security/detect-unsafe-regex': 'off',
    'no-console': 'off',
  },
};
