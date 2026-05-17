import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import eslintReact from '@eslint-react/eslint-plugin';

/**
 * Base ESLint config for Node.js / server-side TypeScript packages.
 * @type {import('typescript-eslint').ConfigArray}
 */
export const node = tseslint.config(
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        rules: {
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    args: 'all',
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_'
                }
            ]
        }
    },
    prettier
);

/**
 * ESLint config for React / Next.js packages.
 * @type {import('typescript-eslint').ConfigArray}
 */
export const react = tseslint.config(
    js.configs.recommended,
    ...tseslint.configs.recommended,
    eslintReact.configs['recommended-typescript'],
    {
        rules: {
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    args: 'all',
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_'
                }
            ]
        }
    },
    prettier
);
