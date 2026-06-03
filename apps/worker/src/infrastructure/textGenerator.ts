import { GoogleGenAI } from '@google/genai';

export interface TextGeneratorOptions {
    systemPrompt?: string;
    maxTokens?: number;
}

export interface TextGenerator {
    generate(prompt: string, options?: TextGeneratorOptions): Promise<string>;
}

export interface GeminiAdapterDeps {
    apiKey: string;
    model?: string;
}

export const createGeminiTextGenerator = (deps: GeminiAdapterDeps): TextGenerator => {
    const ai = new GoogleGenAI({ apiKey: deps.apiKey });
    const model = deps.model ?? 'gemini-3.5-flash';

    return {
        async generate(prompt, options = {}) {
            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: options.systemPrompt ? { systemInstruction: options.systemPrompt } : undefined
            });
            return response.text ?? '';
        }
    };
};
