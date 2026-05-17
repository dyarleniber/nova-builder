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
