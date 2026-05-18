export interface ImageGeneratorOptions {
    width?: number;
    height?: number;
}

export interface ImageGenerator {
    generate(prompt: string, options?: ImageGeneratorOptions): Promise<string>;
}
