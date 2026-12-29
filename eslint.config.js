const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  {
    // marketing, store and tools: scripts that run on a computer, not app code.
    ignores: ['dist/*', 'android/*', 'tools/**', 'marketing/**', 'store/**', 'site/**', 'node_modules/*'],
  },
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
];
