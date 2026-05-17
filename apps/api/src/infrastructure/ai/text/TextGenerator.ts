export interface TextGeneratorOptions {
    systemPrompt?: string;
    maxTokens?: number;
}

export interface TextGenerator {
    generate(prompt: string, options?: TextGeneratorOptions): Promise<string>;
}
