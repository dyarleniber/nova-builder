'use client';

import { createContext, useEffect, useMemo, useReducer } from 'react';
import { defaultLanguage, languageStorageKey, supportedLanguages, translations, type Language } from './translations';

interface I18nContextValue {
    language: Language;
    setLanguage: (language: Language) => void;
    t: (typeof translations)[Language];
}

export const I18nContext = createContext<I18nContextValue | null>(null);

interface Props {
    children: React.ReactNode;
}

const isSupportedLanguage = (language: string | null): language is Language => {
    return supportedLanguages.some((supportedLanguage) => supportedLanguage === language);
};

const languageReducer = (_language: Language, nextLanguage: Language): Language => nextLanguage;

export const I18nProvider = ({ children }: Props) => {
    const [language, setLanguage] = useReducer(languageReducer, defaultLanguage);

    useEffect(() => {
        const storedLanguage = window.localStorage.getItem(languageStorageKey);

        if (isSupportedLanguage(storedLanguage)) {
            setLanguage(storedLanguage);
        }
    }, []);

    useEffect(() => {
        document.documentElement.lang = language;
        window.localStorage.setItem(languageStorageKey, language);
    }, [language]);

    const value = useMemo<I18nContextValue>(
        () => ({
            language,
            setLanguage,
            t: translations[language]
        }),
        [language]
    );

    return <I18nContext value={value}>{children}</I18nContext>;
};
