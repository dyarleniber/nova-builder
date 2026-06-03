import { GoogleGenAI } from '@google/genai';

export interface ImageGeneratorOptions {
    width?: number;
    height?: number;
}

export interface ImageGenerator {
    generate(prompt: string, options?: ImageGeneratorOptions): Promise<string>;
}

export interface GeminiImageAdapterDeps {
    apiKey: string;
}

export const createGeminiImageGenerator = (deps: GeminiImageAdapterDeps): ImageGenerator => {
    const ai = new GoogleGenAI({ apiKey: deps.apiKey });

    return {
        async generate(prompt, _options = {}) {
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
