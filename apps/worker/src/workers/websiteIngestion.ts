import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { MongoClient } from 'mongodb';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { createVertexTextGenerator } from '../infrastructure/textGenerator.js';

export const QUEUE_NAME = 'website-ingestion';

interface JobData {
    workspaceId: string;
    url: string;
}

const extractTextFromHtml = (html: string): string => {
    return html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 8000);
};

const extractColors = (html: string): string[] => {
    const matches = html.match(/#[0-9a-fA-F]{6}/g) ?? [];
    return [...new Set(matches)].slice(0, 10);
};

export const createWebsiteIngestionWorker = (mongoClient: MongoClient, redis: Redis) => {
    const textGenerator = createVertexTextGenerator({
        projectId: config.ai.vertexProjectId,
        location: config.ai.vertexLocation
    });

    return new Worker<JobData>(
        QUEUE_NAME,
        async (job) => {
            const { workspaceId, url } = job.data;
            logger.info('Starting website ingestion', { workspaceId, url });

            let html: string;
            try {
                const response = await fetch(url, {
                    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NovaBuilder/1.0)' },
                    signal: AbortSignal.timeout(15000)
                });
                html = await response.text();
            } catch (err) {
                logger.warn('Failed to fetch website', { url, err });
                throw new Error(`Failed to fetch ${url}`, { cause: err });
            }

            const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
            const descMatch = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
            const title = titleMatch?.[1]?.trim() ?? '';
            const metaDesc = descMatch?.[1]?.trim() ?? '';
            const bodyText = extractTextFromHtml(html);
            const colors = extractColors(html);

            const prompt = `Analyze this website content and extract brand information. Respond ONLY with valid JSON matching this exact schema:
{
  "businessName": "string or null",
  "industry": "string or null",
  "description": "1-3 sentence business description or null",
  "tone": ["array", "of", "tone", "words"],
  "primaryColor": "hex color like #3B82F6 or null",
  "targetAudience": "description of target audience or null",
  "confidence": { "businessName": 0.9, "industry": 0.8 }
}

Website title: ${title}
Meta description: ${metaDesc}
Found colors: ${colors.join(', ')}
Page content: ${bodyText}`;

            const raw = await textGenerator.generate(prompt, {
                systemPrompt:
                    'You are a brand analyst. Extract brand information from website content. Respond only with valid JSON.',
                maxTokens: 1024
            });

            let proposed: Record<string, unknown> = {};
            try {
                const jsonMatch = raw.match(/\{[\s\S]*\}/);
                if (jsonMatch) proposed = JSON.parse(jsonMatch[0]);
            } catch {
                logger.warn('Failed to parse LLM response', { raw });
            }

            const db = mongoClient.db();
            const now = new Date();

            await db.collection('brand_kits').updateOne(
                { workspaceId },
                {
                    $set: {
                        ...(proposed.businessName ? { businessName: proposed.businessName } : {}),
                        ...(proposed.industry ? { industry: proposed.industry } : {}),
                        ...(proposed.description ? { description: proposed.description } : {}),
                        ...(proposed.tone ? { tone: proposed.tone } : {}),
                        ...(proposed.primaryColor ? { primaryColor: proposed.primaryColor } : {}),
                        ...(proposed.targetAudience ? { targetAudience: proposed.targetAudience } : {}),
                        confidence: proposed.confidence ?? {},
                        updatedAt: now
                    },
                    $setOnInsert: { createdAt: now }
                },
                { upsert: true }
            );

            await db
                .collection('onboarding_states')
                .updateOne({ workspaceId }, { $set: { 'partialAnswers.websiteIngestComplete': true, updatedAt: now } });

            logger.info('Website ingestion complete', { workspaceId });
        },
        {
            connection: redis,
            concurrency: 3
        }
    );
};
