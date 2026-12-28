// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // android/ é gerado pelo Expo.
    ignores: ['dist/*', 'android/*'],
  },
  {
    // Rodam no Node, e não no app.
    files: ['app.config.js', 'scripts/*.js', 'loja/*.js'],
    languageOptions: { globals: { __dirname: 'readonly', Buffer: 'readonly' } },
  },
]);
