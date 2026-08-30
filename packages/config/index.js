'use strict';

/** Entry point re-exporting the shared configs so workspaces can require them. */
module.exports = {
  tsconfig: require.resolve('./tsconfig.base.json'),
  eslint: require.resolve('./eslint.config.cjs'),
};
