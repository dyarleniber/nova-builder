import { node } from '@nova-builder/eslint-config';

export default [
    {
        ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**', 'eslint.config.mjs']
    },
    ...node
];
