export interface PlatformModule {
  id: string;
  title: string;
  headline: string;
  description: string;
  features: string[];
}

export const platformModules: PlatformModule[] = [
  {
    id: 'ultrasound',
    title: 'Ultrasound',
    headline: 'A smarter ultrasound workspace.',
    description:
      'Acquire, review and annotate ultrasound studies in one collaborative environment.',
    features: ['Image annotation', 'Measurements', 'Study management', 'Real-time collaboration'],
  },
  {
    id: 'ai',
    title: 'AI Analysis',
    headline: 'Clinical intelligence powered by AI.',
    description:
      'Future AI models assist clinicians with pattern recognition and decision support.',
    features: ['Decision support', 'Risk prediction', 'Quality assurance', 'Explainable AI'],
  },
  {
    id: 'reports',
    title: 'Reporting',
    headline: 'Structured reporting made simple.',
    description: 'Generate consistent, high-quality reports with customizable templates.',
    features: ['Templates', 'Voice dictation', 'Export', 'Sharing'],
  },
];
