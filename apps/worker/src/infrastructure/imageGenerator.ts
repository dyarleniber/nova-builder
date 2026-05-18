export interface ImageGeneratorOptions {
    width?: number;
    height?: number;
}

export interface ImageGenerator {
    generate(prompt: string, options?: ImageGeneratorOptions): Promise<string>;
}

export interface VertexImageAdapterDeps {
    projectId: string;
    location: string;
}

export const createVertexImageGenerator = (deps: VertexImageAdapterDeps): ImageGenerator => {
    return {
        async generate(prompt, _options = {}) {
            const { VertexAI } = await import('@google-cloud/vertexai');
            const vertex = new VertexAI({ project: deps.projectId, location: deps.location });
            const model = vertex.getGenerativeModel({ model: 'imagegeneration@006' });
            const result = await model.generateContent(prompt);
            const part = result.response.candidates?.[0]?.content?.parts?.[0];
            if (part && 'inlineData' in part && part.inlineData?.data) {
                return `data:${part.inlineData.mimeType ?? 'image/png'};base64,${part.inlineData.data}`;
            }
            throw new Error('Image generation returned no data');
        }
    };
};
