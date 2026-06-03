'use client';

import { use } from 'react';
import { I18nContext } from './I18nProvider';

export const useTranslation = () => {
    const context = use(I18nContext);

    if (!context) {
        throw new Error('useTranslation must be used inside I18nProvider');
    }

    return context;
};
