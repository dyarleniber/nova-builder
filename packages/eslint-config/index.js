import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import reactPlugin from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

/**
 * Base ESLint config for Node.js / server-side TypeScript packages.
 * @type {import('typescript-eslint').ConfigArray}
 */
export const node = tseslint.config(js.configs.recommended, ...tseslint.configs.recommended, prettier);

/**
 * ESLint config for React / Next.js packages.
 * @type {import('typescript-eslint').ConfigArray}
 */
export const react = tseslint.config(
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        plugins: {
            react: reactPlugin,
            'react-hooks': reactHooks
        },
        rules: {
            ...reactPlugin.configs.recommended.rules,
            ...reactHooks.configs.recommended.rules,
            'react/react-in-jsx-scope': 'off'
        },
        settings: {
            react: { version: 'detect' }
        }
    },
    prettier
);
