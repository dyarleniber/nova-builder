export interface TextGeneratorOptions {
    systemPrompt?: string;
    maxTokens?: number;
}

export interface TextGenerator {
    generate(prompt: string, options?: TextGeneratorOptions): Promise<string>;
}

export interface VertexAdapterDeps {
    projectId: string;
    location: string;
    model?: string;
}

export const createVertexTextGenerator = (deps: VertexAdapterDeps): TextGenerator => {
    return {
        async generate(prompt, options = {}) {
            const { VertexAI } = await import('@google-cloud/vertexai');
            const vertex = new VertexAI({ project: deps.projectId, location: deps.location });
            const model = vertex.getGenerativeModel({
                model: deps.model ?? 'gemini-2.0-flash-001',
                systemInstruction: options.systemPrompt
                    ? { role: 'system', parts: [{ text: options.systemPrompt }] }
                    : undefined
            });
            const result = await model.generateContent(prompt);
            return result.response.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        }
    };
};
