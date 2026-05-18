import type { MongoClient } from 'mongodb';
import type { Config, TemplateDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

const SYSTEM_TEMPLATES: Omit<TemplateDocument, '_id' | 'createdAt' | 'updatedAt'>[] = [
    {
        id: 'tpl-announcement',
        workspaceId: null,
        name: 'Announcement',
        category: 'announcement',
        description: 'Share exciting news about your business — new product, event, milestone, or update.',
        promptStructure:
            'Write an announcement post. Open with the exciting news, give a brief context, and end with a clear call to action.',
        exampleOutput: "Big news! We're thrilled to announce that [thing]. This means [benefit]. Stay tuned for more!",
        isSystem: true
    },
    {
        id: 'tpl-promotion',
        workspaceId: null,
        name: 'Promotion',
        category: 'promotion',
        description: 'Highlight a special offer, discount, or limited-time deal to drive sales.',
        promptStructure:
            'Write a promotional post. Lead with the offer, create urgency, and include a strong call to action.',
        exampleOutput: '🔥 Limited time: [Offer]. Use code [CODE] — offer ends [Date]. Shop now at [link]!',
        isSystem: true
    },
    {
        id: 'tpl-behind-the-scenes',
        workspaceId: null,
        name: 'Behind the Scenes',
        category: 'behind-the-scenes',
        description: 'Give followers an authentic peek into how your business operates.',
        promptStructure:
            'Write a behind-the-scenes post. Share something real and human about running the business. Be conversational and warm.',
        exampleOutput:
            "Ever wonder what goes into making [product]? Here's a peek behind the curtain — [detail]. It's the little things that make the difference.",
        isSystem: true
    },
    {
        id: 'tpl-customer-story',
        workspaceId: null,
        name: 'Customer Story',
        category: 'customer-story',
        description: 'Share a customer success story or testimonial to build social proof.',
        promptStructure:
            'Write a customer story post. Describe the customer situation, the transformation, and their result. Keep it relatable.',
        exampleOutput:
            '[Customer name] came to us struggling with [problem]. After [your solution], they [result]. We love hearing stories like this!',
        isSystem: true
    },
    {
        id: 'tpl-product-spotlight',
        workspaceId: null,
        name: 'Product Spotlight',
        category: 'product-spotlight',
        description: 'Feature a specific product or service with its key benefits.',
        promptStructure:
            'Write a product spotlight post. Describe what the product is, who it is for, and its top benefits. End with a CTA.',
        exampleOutput:
            'Introducing [Product] — designed for [audience]. The top benefits: [1, 2, 3]. Ready to try it? [Link]',
        isSystem: true
    },
    {
        id: 'tpl-educational',
        workspaceId: null,
        name: 'Educational Tip',
        category: 'educational',
        description: 'Share a useful tip or insight related to your industry.',
        promptStructure:
            'Write an educational post. Teach one useful thing. Use a listicle or numbered format if it helps clarity.',
        exampleOutput: '3 things [audience] should know about [topic]: 1️⃣ [tip] 2️⃣ [tip] 3️⃣ [tip] Save this for later!',
        isSystem: true
    },
    {
        id: 'tpl-seasonal',
        workspaceId: null,
        name: 'Seasonal',
        category: 'seasonal',
        description: 'Create content tied to the current season or an upcoming seasonal event.',
        promptStructure:
            'Write a seasonal post. Connect the current season or upcoming holiday to the business in a natural, warm way.',
        exampleOutput:
            '☀️ [Season] is here! We love this time of year because [reason]. Perfect time to [seasonal tie-in].',
        isSystem: true
    },
    {
        id: 'tpl-holiday',
        workspaceId: null,
        name: 'Holiday',
        category: 'holiday',
        description: 'Mark a holiday or celebration with a post that feels genuine, not generic.',
        promptStructure:
            'Write a holiday post. Acknowledge the holiday authentically, tie it to your brand values, and make it warm.',
        exampleOutput:
            'Happy [Holiday] from our team to yours! 🎉 This day we especially think about [value]. Thank you for being part of our community.',
        isSystem: true
    },
    {
        id: 'tpl-motivational',
        workspaceId: null,
        name: 'Motivational',
        category: 'motivational',
        description: 'Share an inspiring quote, mindset, or story that resonates with your audience.',
        promptStructure:
            'Write a motivational post. Use a short, punchy opening. Relate it to the business values or audience aspirations.',
        exampleOutput:
            '"[Quote or insight]" — this is something we remind ourselves of every day. What drives you to keep going? 👇',
        isSystem: true
    }
];

export const seedTemplates = async ({ mongoClient, config }: Dependencies): Promise<void> => {
    const col = mongoClient().db().collection<TemplateDocument>(config.db.collections.templates);

    const now = new Date();

    for (const tpl of SYSTEM_TEMPLATES) {
        await col.updateOne(
            { id: tpl.id },
            {
                $set: { ...tpl, updatedAt: now },
                $setOnInsert: { createdAt: now }
            },
            { upsert: true }
        );
    }
};
