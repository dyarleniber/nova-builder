export interface User {
    id: string;
    email: string;
    emailVerified: boolean;
    name: string | null;
    image: string | null;
    locale: string;
    timezone: string;
    notificationPreferences: NotificationPreferences | null;
    lastSeenAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface NotificationPreferences {
    channels: { email: boolean; inApp: boolean };
    events: { postsReady: boolean; postsPublished: boolean; failures: boolean; weeklyDigest: boolean };
}

export interface Workspace {
    id: string;
    name: string;
    ownerId: string;
    settings: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}

export interface OnboardingState {
    id: string;
    workspaceId: string;
    currentStep: number;
    completedSteps: number[];
    partialAnswers: Record<string, unknown>;
    completedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface MeResponse {
    user: User;
    workspace: Workspace;
    onboarding: OnboardingState;
}

export type AssetCategory = 'logo' | 'product' | 'team' | 'lifestyle' | 'background' | 'other';
export type AssetStatus = 'pending' | 'ready' | 'deleted';
export type ContentPlatform = 'instagram' | 'facebook' | 'linkedin' | 'twitter' | 'tiktok';
export type ContentGoal = 'awareness' | 'engagement' | 'leads' | 'sales' | 'retention';
export type PostingCadence = 'daily' | '3x_week' | '2x_week' | 'weekly';

export interface BrandKitGuidelines {
    alwaysUse: string[];
    avoid: string[];
    extraInstructions: string;
}

export interface BrandKit {
    id: string;
    workspaceId: string;
    businessName: string | null;
    industry: string | null;
    description: string | null;
    primaryColor: string | null;
    secondaryColor: string | null;
    accentColor: string | null;
    logoUrl: string | null;
    fontFamily: string | null;
    visualStyle: string | null;
    tone: string[];
    writingStyle: string | null;
    targetAudience: string | null;
    audienceAge: string | null;
    audienceLocation: string | null;
    competitors: string[];
    guidelines: BrandKitGuidelines | null;
    confidence: Record<string, number> | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface Product {
    id: string;
    workspaceId: string;
    name: string;
    description: string | null;
    price: string | null;
    url: string | null;
    promoteInNextCampaign: boolean;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface Asset {
    id: string;
    workspaceId: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    r2Key: string;
    publicUrl: string | null;
    category: AssetCategory;
    tags: string[];
    status: AssetStatus;
    classifiedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface ContentPillar {
    name: string;
    description: string;
    percentage: number;
}

export interface ImportantDate {
    id: string;
    label: string;
    date: string;
    type: 'promote' | 'celebrate' | 'remind';
}

export interface Strategy {
    id: string;
    workspaceId: string;
    goals: ContentGoal[];
    cadence: PostingCadence | null;
    platforms: ContentPlatform[];
    pillars: ContentPillar[];
    importantDates: ImportantDate[];
    targetAudience: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export type PostStatus = 'draft' | 'needs_approval' | 'approved' | 'scheduled' | 'published' | 'failed';

export interface PostRevision {
    id: string;
    caption: string;
    hashtags: string[];
    editedAt: Date;
    editedBy: 'ai' | 'user';
}

export interface Post {
    id: string;
    workspaceId: string;
    status: PostStatus;
    caption: string;
    hashtags: string[];
    imageUrl: string | null;
    imagePrompt: string | null;
    pillar: string | null;
    scheduledAt: Date | null;
    publishedAt: Date | null;
    sharedAt: Date | null;
    platform: ContentPlatform | null;
    generationJobId: string | null;
    revisions: PostRevision[];
    createdAt: Date;
    updatedAt: Date;
}

export interface AuditLog {
    id: string;
    workspaceId: string;
    entityType: 'post';
    entityId: string;
    action: string;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    performedBy: 'user' | 'system';
    performedAt: Date;
}

export interface GenerationEvent {
    id: string;
    workspaceId: string;
    jobId: string;
    step: string;
    status: 'started' | 'completed' | 'failed';
    detail: string | null;
    occurredAt: Date;
}

export type TemplateCategory =
    | 'announcement'
    | 'promotion'
    | 'behind-the-scenes'
    | 'customer-story'
    | 'product-spotlight'
    | 'educational'
    | 'seasonal'
    | 'holiday'
    | 'motivational';

export interface Template {
    id: string;
    workspaceId: string | null;
    name: string;
    category: TemplateCategory;
    description: string;
    promptStructure: string;
    exampleOutput: string | null;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export type GenerationFeedbackType = 'kept-as-is' | 'edited-heavily' | 'rejected';

export type NotificationType = 'posts_ready' | 'post_published' | 'post_failed' | 'week_generated';

export interface Notification {
    id: string;
    workspaceId: string;
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
    readAt: Date | null;
    createdAt: Date;
}

export interface FeedbackSubmission {
    id: string;
    userId: string;
    workspaceId: string;
    rating: number;
    text: string | null;
    route: string | null;
    createdAt: Date;
}
