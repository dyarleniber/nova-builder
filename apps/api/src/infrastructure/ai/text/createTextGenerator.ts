import type { TextGenerator } from './TextGenerator.js';

interface Options {
    tier: 'fast' | 'quality';
    projectId: string;
    location: string;
}

export const createTextGenerator = (_options: Options): TextGenerator => {
    return {
        async generate(_prompt, _options) {
            throw new Error('TextGenerator not configured — use worker for AI tasks');
        }
    };
};
