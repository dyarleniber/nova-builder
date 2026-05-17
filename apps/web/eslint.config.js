import { react } from '@nova-builder/eslint-config';
export default [...react, { ignores: ['.next/**', 'next-env.d.ts', 'coverage/**'] }];
