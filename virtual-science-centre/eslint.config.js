import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'dist-single', 'node_modules', 'previews', 'test-results', 'shots', 'public/pose'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'off',
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  // helper scripts run in Node and pass functions to the browser, so undefined-name checks only add noise there
  { files: ['tools/**', 'dev/**', '*.config.*'], rules: { 'no-undef': 'off' } },
);
