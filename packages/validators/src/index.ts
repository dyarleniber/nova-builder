import { z } from 'zod';

export const UpdateProfileSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    image: z.string().url().optional(),
    locale: z.string().min(2).max(10).optional(),
    timezone: z.string().min(1).max(100).optional(),
    notificationPreferences: z
        .object({
            channels: z.object({ email: z.boolean(), inApp: z.boolean() }),
            events: z.object({
                postsReady: z.boolean(),
                postsPublished: z.boolean(),
                failures: z.boolean(),
                weeklyDigest: z.boolean()
            })
        })
        .optional()
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

export const PatchOnboardingSchema = z.object({
    currentStep: z.number().int().min(1).max(8).optional(),
    completedSteps: z.array(z.number().int()).optional(),
    partialAnswers: z.record(z.string(), z.unknown()).optional()
});
export type PatchOnboardingInput = z.infer<typeof PatchOnboardingSchema>;

export const IngestWebsiteSchema = z.object({
    url: z.string().url()
});
export type IngestWebsiteInput = z.infer<typeof IngestWebsiteSchema>;

export const PatchBrandKitSchema = z.object({
    businessName: z.string().min(1).max(200).nullish(),
    industry: z.string().max(100).nullish(),
    description: z.string().max(2000).nullish(),
    primaryColor: z.string().max(20).nullish(),
    secondaryColor: z.string().max(20).nullish(),
    accentColor: z.string().max(20).nullish(),
    logoUrl: z.string().url().nullish(),
    fontFamily: z.string().max(100).nullish(),
    visualStyle: z.string().max(100).nullish(),
    tone: z.array(z.string()).optional(),
    writingStyle: z.string().max(200).nullish(),
    targetAudience: z.string().max(500).nullish(),
    audienceAge: z.string().max(100).nullish(),
    audienceLocation: z.string().max(200).nullish(),
    competitors: z.array(z.string()).optional()
});
export type PatchBrandKitInput = z.infer<typeof PatchBrandKitSchema>;

export const BrandKitFromQuestionnaireSchema = z.object({
    businessName: z.string().min(1).max(200),
    industry: z.string().max(100).optional(),
    description: z.string().max(2000).optional(),
    tone: z.array(z.string()).min(1),
    writingStyle: z.string().max(200).optional(),
    targetAudience: z.string().max(500).optional(),
    audienceAge: z.string().max(100).optional(),
    audienceLocation: z.string().max(200).optional(),
    competitors: z.array(z.string()).optional()
});
export type BrandKitFromQuestionnaireInput = z.infer<typeof BrandKitFromQuestionnaireSchema>;

export const PatchBrandKitGuidelinesSchema = z.object({
    alwaysUse: z.array(z.string()).optional(),
    avoid: z.array(z.string()).optional(),
    extraInstructions: z.string().max(2000).optional()
});
export type PatchBrandKitGuidelinesInput = z.infer<typeof PatchBrandKitGuidelinesSchema>;

export const CreateProductSchema = z.object({
    name: z.string().min(1).max(200),
    description: z.string().max(2000).nullish(),
    price: z.string().max(100).nullish(),
    url: z.string().url().nullish(),
    promoteInNextCampaign: z.boolean().default(false)
});
export type CreateProductInput = z.infer<typeof CreateProductSchema>;

export const PatchProductSchema = z.object({
    name: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).nullish(),
    price: z.string().max(100).nullish(),
    url: z.string().url().nullish(),
    promoteInNextCampaign: z.boolean().optional(),
    sortOrder: z.number().int().optional()
});
export type PatchProductInput = z.infer<typeof PatchProductSchema>;

export const AssetUploadUrlSchema = z.object({
    filename: z.string().min(1),
    mimeType: z.string().min(1),
    sizeBytes: z.number().int().positive(),
    category: z.enum(['logo', 'product', 'team', 'lifestyle', 'background', 'other'])
});
export type AssetUploadUrlInput = z.infer<typeof AssetUploadUrlSchema>;

export const AssetConfirmSchema = z.object({
    tags: z.array(z.string()).optional()
});
export type AssetConfirmInput = z.infer<typeof AssetConfirmSchema>;

export const PatchAssetSchema = z.object({
    category: z.enum(['logo', 'product', 'team', 'lifestyle', 'background', 'other']).optional(),
    tags: z.array(z.string()).optional()
});
export type PatchAssetInput = z.infer<typeof PatchAssetSchema>;

export const StrategyFromQuestionnaireSchema = z.object({
    goals: z.array(z.enum(['awareness', 'engagement', 'leads', 'sales', 'retention'])).min(1),
    cadence: z.enum(['daily', '3x_week', '2x_week', 'weekly']).nullish(),
    platforms: z.array(z.enum(['instagram', 'facebook', 'linkedin', 'twitter', 'tiktok'])).min(1),
    pillars: z
        .array(
            z.object({
                name: z.string().min(1),
                description: z.string(),
                percentage: z.number().int().min(0).max(100)
            })
        )
        .optional(),
    targetAudience: z.string().max(500).nullish()
});
export type StrategyFromQuestionnaireInput = z.infer<typeof StrategyFromQuestionnaireSchema>;
