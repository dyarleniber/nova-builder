import type { ImageGenerator } from './ImageGenerator.js';

interface Options {
    projectId: string;
    location: string;
}

export const createImageGenerator = (_options: Options): ImageGenerator => {
    return {
        async generate(_prompt, _options) {
            throw new Error('ImageGenerator not configured — use worker for AI tasks');
        }
    };
};
