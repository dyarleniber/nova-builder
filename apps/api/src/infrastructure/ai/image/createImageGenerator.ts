import { GoogleGenAI } from '@google/genai';
import type { ImageGenerator } from './ImageGenerator.js';

interface Options {
    apiKey: string;
}

export const createImageGenerator = (options: Options): ImageGenerator => {
    const ai = new GoogleGenAI({ apiKey: options.apiKey });

    return {
        async generate(prompt, _generatorOptions = {}) {
            const response = await ai.models.generateContent({
                model: 'gemini-3.1-flash-image',
                contents: prompt
            });

            for (const part of response.candidates?.[0]?.content?.parts ?? []) {
                if (part.inlineData?.data) {
                    return `data:${part.inlineData.mimeType ?? 'image/png'};base64,${part.inlineData.data}`;
                }
            }

            throw new Error('Image generation returned no data');
        }
    };
};
