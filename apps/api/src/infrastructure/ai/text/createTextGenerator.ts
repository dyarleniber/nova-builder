import { GoogleGenAI } from '@google/genai';
import type { TextGenerator } from './TextGenerator.js';

interface Options {
    tier: 'fast' | 'quality';
    apiKey: string;
}

const MODEL_BY_TIER: Record<Options['tier'], string> = {
    fast: 'gemini-3.5-flash',
    quality: 'gemini-3.5-flash'
};

export const createTextGenerator = (options: Options): TextGenerator => {
    const ai = new GoogleGenAI({ apiKey: options.apiKey });

    return {
        async generate(prompt, generatorOptions = {}) {
            const response = await ai.models.generateContent({
                model: MODEL_BY_TIER[options.tier],
                contents: prompt,
                config: generatorOptions.systemPrompt ? { systemInstruction: generatorOptions.systemPrompt } : undefined
            });
            return response.text ?? '';
        }
    };
};
