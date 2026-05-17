'use client';

import { createContext, use } from 'react';
import type { MeResponse } from '@nova-builder/types';

const WorkspaceContext = createContext<MeResponse | null>(null);

interface Props {
    value: MeResponse;
    children: React.ReactNode;
}

export const WorkspaceProvider = ({ value, children }: Props) => {
    return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
};

export const useWorkspace = (): MeResponse => {
    const ctx = use(WorkspaceContext);
    if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
    return ctx;
};
