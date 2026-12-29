import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default defineConfig(
  globalIgnores(['dist', 'coverage']),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    // позначка вимкнення, яка вже нічого не вимикає, теж помилка
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      eqeqeq: 'error',
      'no-console': ['warn', { allow: ['error', 'warn'] }],
      // рядок не стає ні кодом, ні розміткою (ЛР20). Рядок у setTimeout і new Function
      // забороняє no-implied-eval з набору strictTypeChecked
      'no-eval': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'AssignmentExpression > MemberExpression.left[property.name=/^(innerHTML|outerHTML)$/]',
          message: 'Використовуйте textContent або створення елементів.',
        },
        {
          selector: 'CallExpression[callee.property.name=/^(insertAdjacentHTML|write|writeln)$/]',
          message: 'Вставлення HTML з рядка заборонено.',
        },
      ],
    },
  },
  {
    // тест може підготувати сталу розмітку через innerHTML: це не вивід даних
    files: ['tests/**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    // код, що виконується в Node.js: projectService знаходить лише tsconfig.json, тому конфігурацію вказано явно
    files: ['vite.config.ts', 'html-partials.ts', 'csp-plugin.ts', 'tests/node/**/*.ts'],
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: false,
        project: './tsconfig.node.json',
      },
    },
  },
  {
    files: ['eslint.config.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  prettier,
);
