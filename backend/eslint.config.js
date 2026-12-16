// ESLint checks the code for common mistakes (unused variables, typos in names...).
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['node_modules/', 'coverage/'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node, ...globals.jest },
    },
    rules: {
      // Express error handlers need 4 parameters even if "next" is unused;
      // a name starting with "_" marks a parameter as intentionally unused.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
];
