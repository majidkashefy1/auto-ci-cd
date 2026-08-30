/** Workspace ESLint config — layers the shared rules from @auto-ci-cd/config. */
'use strict';

module.exports = {
  root: true,
  extends: [require.resolve('@auto-ci-cd/config/eslint.config.cjs')],
};
