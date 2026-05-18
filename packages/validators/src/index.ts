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
    businessName: z.string().min(1, 'Business name is required').max(200),
    industry: z.string().max(100).optional(),
    description: z.string().max(2000).optional(),
    tone: z.array(z.string()).min(1, 'Select at least one tone'),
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

export const PatchStrategySchema = z.object({
    goals: z
        .array(z.enum(['awareness', 'engagement', 'leads', 'sales', 'retention']))
        .min(1)
        .optional(),
    cadence: z.enum(['daily', '3x_week', '2x_week', 'weekly']).nullish(),
    platforms: z
        .array(z.enum(['instagram', 'facebook', 'linkedin', 'twitter', 'tiktok']))
        .min(1)
        .optional(),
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
export type PatchStrategyInput = z.infer<typeof PatchStrategySchema>;

export const PatchPostSchema = z.object({
    caption: z.string().max(2200).optional(),
    hashtags: z.array(z.string()).optional(),
    imageUrl: z.string().url().nullish(),
    pillar: z.string().max(100).nullish(),
    scheduledAt: z.string().datetime().nullish()
});
export type PatchPostInput = z.infer<typeof PatchPostSchema>;

export const PostStatusActionSchema = z.object({
    action: z.enum(['approve', 'reject', 'draft', 'unschedule'])
});
export type PostStatusActionInput = z.infer<typeof PostStatusActionSchema>;

export const RewriteCaptionSchema = z.object({
    postId: z.string().min(1),
    instruction: z.string().min(1).max(500)
});
export type RewriteCaptionInput = z.infer<typeof RewriteCaptionSchema>;

export const GenerateImageSchema = z.object({
    postId: z.string().min(1),
    prompt: z.string().min(1).max(500).optional()
});
export type GenerateImageInput = z.infer<typeof GenerateImageSchema>;

export const GeneratePreviewSchema = z.object({
    pillar: z.string().optional(),
    platform: z.enum(['instagram', 'facebook', 'linkedin', 'twitter', 'tiktok']).optional()
});
export type GeneratePreviewInput = z.infer<typeof GeneratePreviewSchema>;

export const GenerateOnDemandSchema = z.discriminatedUnion('type', [
    z.object({
        type: z.literal('template'),
        templateId: z.string().min(1),
        variantCount: z.number().int().min(1).max(5).default(3)
    }),
    z.object({
        type: z.literal('prompt'),
        text: z.string().min(1).max(1000),
        variantCount: z.number().int().min(1).max(5).default(3)
    }),
    z.object({
        type: z.literal('asset'),
        assetId: z.string().min(1),
        prompt: z.string().max(500).optional(),
        variantCount: z.number().int().min(1).max(5).default(3)
    })
]);
export type GenerateOnDemandInput = z.infer<typeof GenerateOnDemandSchema>;

export const GenerateVariantsSchema = z.object({
    feedbackNote: z.string().max(500).optional()
});
export type GenerateVariantsInput = z.infer<typeof GenerateVariantsSchema>;

export const GenerationFeedbackSchema = z.object({
    postId: z.string().min(1),
    feedbackType: z.enum(['kept-as-is', 'edited-heavily', 'rejected']),
    reason: z.string().max(500).optional()
});
export type GenerationFeedbackInput = z.infer<typeof GenerationFeedbackSchema>;

export const CreateImportantDateSchema = z.object({
    label: z.string().min(1).max(200),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    type: z.enum(['promote', 'celebrate', 'remind']),
    description: z.string().max(500).optional()
});
export type CreateImportantDateInput = z.infer<typeof CreateImportantDateSchema>;

export const PatchImportantDateSchema = z.object({
    label: z.string().min(1).max(200).optional(),
    date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    type: z.enum(['promote', 'celebrate', 'remind']).optional(),
    description: z.string().max(500).optional()
});
export type PatchImportantDateInput = z.infer<typeof PatchImportantDateSchema>;

export const MarkNotificationsReadSchema = z
    .object({
        ids: z.array(z.string().min(1)).min(1).optional(),
        all: z.boolean().optional()
    })
    .refine((d) => d.ids !== undefined || d.all === true, {
        message: 'Either ids or all:true is required'
    });
export type MarkNotificationsReadInput = z.infer<typeof MarkNotificationsReadSchema>;

export const PatchNotificationPreferencesSchema = z.object({
    channels: z.object({ email: z.boolean(), inApp: z.boolean() }).optional(),
    events: z
        .object({
            postsReady: z.boolean(),
            postsPublished: z.boolean(),
            failures: z.boolean(),
            weeklyDigest: z.boolean()
        })
        .optional()
});
export type PatchNotificationPreferencesInput = z.infer<typeof PatchNotificationPreferencesSchema>;

export const SubmitFeedbackSchema = z.object({
    rating: z.number().int().min(1).max(5),
    text: z.string().max(2000).optional(),
    route: z.string().max(200).optional()
});
export type SubmitFeedbackInput = z.infer<typeof SubmitFeedbackSchema>;

export const BulkApproveSchema = z
    .object({
        postIds: z.array(z.string().min(1)).min(1).optional(),
        dateFrom: z.string().datetime().optional(),
        dateTo: z.string().datetime().optional()
    })
    .refine((data) => data.postIds !== undefined || (data.dateFrom !== undefined && data.dateTo !== undefined), {
        message: 'Either postIds or a dateFrom+dateTo range is required'
    });
export type BulkApproveInput = z.infer<typeof BulkApproveSchema>;

export const StrategyFromQuestionnaireSchema = z.object({
    goals: z
        .array(z.enum(['awareness', 'engagement', 'leads', 'sales', 'retention']))
        .min(1, 'Select at least one goal'),
    cadence: z.enum(['daily', '3x_week', '2x_week', 'weekly']).nullish(),
    platforms: z
        .array(z.enum(['instagram', 'facebook', 'linkedin', 'twitter', 'tiktok']))
        .min(1, 'Select at least one platform'),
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
