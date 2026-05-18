import type { ImageGenerator } from '../ai/image/ImageGenerator.js';

export const createMockImageGenerator = (): ImageGenerator => {
    return {
        async generate(_prompt, _options) {
            return 'https://placehold.co/1080x1080/E9E4DC/4A4A4A.png';
        }
    };
};
