import { BrainCircuit, Activity, FileText, Users, Database, Sparkles } from 'lucide-react';

import type { PlatformNode } from './platform.types';

export const platformNodes: PlatformNode[] = [
  {
    id: 'ai',
    title: 'AI Intelligence',
    description: 'Clinical decision support powered by explainable AI.',
    icon: BrainCircuit,
    accent: 'primary',
    position: 'top',
    connections: ['ultrasound', 'reporting', 'analytics'],
  },

  {
    id: 'ultrasound',
    title: 'Ultrasound',
    description: 'Real-time acquisition and workflow management.',
    icon: Activity,
    accent: 'info',
    position: 'left',
    connections: ['cloud', 'reporting'],
  },

  {
    id: 'reporting',
    title: 'Structured Reporting',
    description: 'Generate standardized reports with AI assistance.',
    icon: FileText,
    accent: 'success',
    position: 'center',
    connections: ['cloud', 'analytics'],
  },

  {
    id: 'analytics',
    title: 'Clinical Insights',
    description: 'Operational metrics and quality improvement.',
    icon: Sparkles,
    accent: 'warning',
    position: 'right',
    connections: ['cloud'],
  },

  {
    id: 'cloud',
    title: 'Unified Cloud',
    description: 'Secure storage, synchronization and collaboration.',
    icon: Database,
    accent: 'primary',
    position: 'bottom',
    connections: ['collaboration'],
  },

  {
    id: 'collaboration',
    title: 'Clinical Collaboration',
    description: 'Radiologists and clinicians working together seamlessly.',
    icon: Users,
    accent: 'info',
    position: 'bottom',
    connections: [],
  },
];
