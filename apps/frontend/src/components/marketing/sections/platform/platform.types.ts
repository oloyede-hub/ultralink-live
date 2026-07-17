import type { LucideIcon } from 'lucide-react';

export interface PlatformNode {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;

  accent: 'primary' | 'success' | 'warning' | 'info';

  position: 'top' | 'left' | 'center' | 'right' | 'bottom';

  connections: string[];
}
