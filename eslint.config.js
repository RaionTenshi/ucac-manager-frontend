// @ts-check
const { defineConfig } = require('eslint/config');
const angular = require('angular-eslint');
const tseslint = require('typescript-eslint');

/** Interdit des imports à une couche de l'app, avec l'explication affichée au développeur. */
function forbidImports(regex, message) {
  return { 'no-restricted-imports': ['error', { patterns: [{ regex, message }] }] };
}

module.exports = defineConfig([
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strict, tseslint.configs.stylistic, angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        [
          { type: 'element', prefix: 'app', style: 'kebab-case' },
          { type: 'attribute', prefix: 'app', style: 'camelCase' },
        ],
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-max-inline-declarations': ['error', { template: 0, styles: 0 }],
      '@typescript-eslint/no-explicit-any': 'error',
      // Une classe Angular peut être vide : tout est alors dans son décorateur.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      'no-console': ['error', { allow: ['error'] }],
      eqeqeq: 'error',
      'no-debugger': 'error',
      // Une erreur ignorée en silence est interdite : catch ne reste jamais vide.
      'no-empty': 'error',
    },
  },
  {
    files: ['src/app/core/**/*.ts'],
    rules: forbidImports(
      String.raw`^@features/|^@shared/ui/|^\.\.?/(.*/)?(features|shared/ui)/`,
      'core ne connaît ni les pages (features) ni les composants visuels (shared/ui).',
    ),
  },
  {
    files: ['src/app/shared/**/*.ts'],
    rules: forbidImports(
      String.raw`^@core/|^@features/|^\.\.?/(.*/)?(core|features)/`,
      "shared ne connaît que shared : il doit rester réutilisable partout dans l'app.",
    ),
  },
  {
    files: ['src/app/features/**/*.ts'],
    rules: forbidImports(
      String.raw`^@features/|^\.\.?/(.*/)?features/`,
      "Une feature n'importe jamais une autre feature. Dans la même feature, utilise un chemin relatif.",
    ),
  },
  {
    // Seule exception aux templates dans le TypeScript : les petits composants de test.
    files: ['**/*.spec.ts'],
    rules: { '@angular-eslint/component-max-inline-declarations': 'off' },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
]);
