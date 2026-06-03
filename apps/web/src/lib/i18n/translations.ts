export const supportedLanguages = ['it', 'en'] as const;

export type Language = (typeof supportedLanguages)[number];

export const defaultLanguage: Language = 'it';

export const languageStorageKey = 'nova-builder-language';

export const languageLabels: Record<Language, string> = {
    it: 'Italiano',
    en: 'English'
};

export const translations = {
    it: {
        marketing: {
            nav: {
                howItWorks: 'Come funziona',
                features: 'Funzionalita',
                getStarted: 'Inizia',
                signIn: 'Accedi',
                languageLabel: 'Lingua'
            },
            hero: {
                eyebrow: 'Aiuto per i social media delle piccole imprese',
                title: 'Trasforma i dettagli della tua attivita in post che puoi davvero usare.',
                description:
                    'Nova Builder impara la tua attivita, pianifica contenuti utili e ti offre un posto tranquillo per rivedere tutto prima della pubblicazione.',
                primaryCta: 'Inizia con un link magico',
                secondaryCta: 'Scopri come funziona',
                previewEyebrow: 'Questa settimana',
                previewTitle: 'Pronto da rivedere',
                previewBadge: '3 post',
                previewItems: ['Voce del brand pronta', 'Prima settimana preparata', 'Post in attesa di approvazione'],
                postIdeaTitle: 'Idea per il post di lunedi',
                postIdeaDescription:
                    'Presenta il tuo servizio piu richiesto con un consiglio semplice e una foto del tuo locale.'
            },
            workflow: {
                eyebrow: 'Come funziona',
                title: 'Parti da quello che sai gia.',
                description:
                    'Non devi imparare a scrivere prompt o costruire una strategia da zero. Il prodotto ti chiede dettagli pratici e li trasforma in un piano che puoi rivedere.',
                steps: [
                    {
                        label: 'Passo 1',
                        title: 'Raccontaci la tua attivita',
                        description:
                            'Aggiungi sito web, servizi, prodotti, tono, pubblico e alcuni dettagli che rendono diversa la tua attivita.'
                    },
                    {
                        label: 'Passo 2',
                        title: 'Rivedi il piano dei contenuti',
                        description:
                            'Nova Builder trasforma quel contesto in idee, bozze di post e un calendario semplice settimana per settimana.'
                    },
                    {
                        label: 'Passo 3',
                        title: 'Approva prima della pubblicazione',
                        description:
                            'Hai sempre il controllo. Modifica, approva o salta i post prima di condividerli con il tuo pubblico.'
                    }
                ]
            },
            features: {
                eyebrow: 'Pensato per chi ha poco tempo',
                title: 'Meno pagina bianca, piu bozze utili.',
                description:
                    'L’app tiene in ordine le parti difficili: contesto dell’attivita, idee di contenuto, approvazione e un calendario semplice.',
                items: [
                    {
                        title: 'Un profilo brand che migliora nel tempo',
                        description:
                            'Raccogli servizi, voce, colori, prodotti, pubblico e le parole che preferisci evitare.'
                    },
                    {
                        title: 'Contenuti basati sui tuoi asset reali',
                        description:
                            'Usa foto del locale, dei prodotti, del team o del sito, cosi i post sembrano davvero tuoi.'
                    },
                    {
                        title: 'Un calendario facile da capire',
                        description:
                            'Vedi cosa e pianificato, cosa richiede approvazione e cosa e pronto da condividere.'
                    },
                    {
                        title: 'Bozze AI con regole chiare',
                        description:
                            'Template, contesto aziendale e passaggi di approvazione mantengono il lavoro utile e non generico.'
                    }
                ]
            },
            cta: {
                eyebrow: 'Pronto quando vuoi',
                title: 'Costruisci una routine contenuti piu tranquilla per la tua attivita.',
                description:
                    'Accedi con un link magico, aggiungi i dettagli della tua attivita e inizia a rivedere idee di contenuto pensate per il tuo brand.',
                button: 'Inizia con un link magico'
            }
        }
    },
    en: {
        marketing: {
            nav: {
                howItWorks: 'How it works',
                features: 'Features',
                getStarted: 'Get started',
                signIn: 'Sign in',
                languageLabel: 'Language'
            },
            hero: {
                eyebrow: 'Social media help for small businesses',
                title: 'Turn your business details into posts you can actually use.',
                description:
                    'Nova Builder learns your business, plans useful content, and gives you a calm place to review everything before it goes out.',
                primaryCta: 'Start with a magic link',
                secondaryCta: 'See how it works',
                previewEyebrow: 'This week',
                previewTitle: 'Ready to review',
                previewBadge: '3 posts',
                previewItems: ['Brand voice ready', 'First week drafted', 'Posts waiting for approval'],
                postIdeaTitle: 'Monday post idea',
                postIdeaDescription:
                    'Introduce your most requested service with a friendly tip and one photo from your place.'
            },
            workflow: {
                eyebrow: 'How it works',
                title: 'Start with what you already know.',
                description:
                    'You do not need to learn prompting or build a content strategy from scratch. The product asks for practical details and turns them into a plan you can review.',
                steps: [
                    {
                        label: 'Step 1',
                        title: 'Tell us about your business',
                        description:
                            'Add your website, services, products, tone, audience, and a few details that make your business different.'
                    },
                    {
                        label: 'Step 2',
                        title: 'Review the content plan',
                        description:
                            'Nova Builder turns that context into content ideas, post drafts, and a simple week-by-week calendar.'
                    },
                    {
                        label: 'Step 3',
                        title: 'Approve before anything goes out',
                        description:
                            'You stay in control. Edit, approve, or skip posts before sharing them with your audience.'
                    }
                ]
            },
            features: {
                eyebrow: 'Built for busy owners',
                title: 'Less blank page, more useful drafts.',
                description:
                    'The app keeps the hard parts organized: business context, content ideas, approval, and a simple calendar.',
                items: [
                    {
                        title: 'A brand profile that keeps improving',
                        description:
                            'Capture your services, voice, colors, products, audience, and the words you prefer to avoid.'
                    },
                    {
                        title: 'Content based on your real assets',
                        description:
                            'Use photos of your place, products, team, or website so posts feel specific to your business.'
                    },
                    {
                        title: 'A calendar you can understand',
                        description:
                            'See what is planned, what needs approval, and what is ready to share without digging through prompts.'
                    },
                    {
                        title: 'AI drafts with guardrails',
                        description:
                            'Templates, business context, and approval steps keep the work useful instead of generic AI output.'
                    }
                ]
            },
            cta: {
                eyebrow: 'Ready when you are',
                title: 'Build a calmer content routine for your business.',
                description:
                    'Sign in with a magic link, add your business details, and start reviewing content ideas made for your brand.',
                button: 'Start with a magic link'
            }
        }
    }
} as const;
