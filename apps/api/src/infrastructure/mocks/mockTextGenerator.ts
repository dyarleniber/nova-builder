import type { TextGenerator } from '../ai/text/TextGenerator.js';

const BRAND_KIT_JSON = JSON.stringify({
    businessName: 'Acme Coffee Roasters',
    industry: 'Food & Beverage',
    description:
        'A boutique coffee roastery that sources single-origin beans and roasts them to order for an exceptional cup every time.',
    tone: ['warm', 'authentic', 'knowledgeable'],
    primaryColor: '#5C3317',
    targetAudience: 'Coffee enthusiasts aged 25–45 who value quality over convenience.',
    confidence: {
        businessName: 0.95,
        industry: 0.9,
        description: 0.85,
        tone: 0.8,
        primaryColor: 0.7,
        targetAudience: 0.75
    }
});

export const createMockTextGenerator = (): TextGenerator => ({
    async generate(prompt) {
        const lower = prompt.toLowerCase();

        if (lower.includes('classify') || lower.includes('category')) {
            return 'product';
        }

        if (lower.includes('brand') || lower.includes('website') || lower.includes('analyze')) {
            return BRAND_KIT_JSON;
        }

        return 'This is a placeholder response from the dev mock text generator.';
    }
});
