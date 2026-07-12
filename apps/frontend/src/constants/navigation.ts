import {
  CalendarDays,
  LayoutDashboard,
  MonitorCheck,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavigationItem {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  badge?: number | string;
}

export interface NavigationGroup {
  title: string;
  items: NavigationItem[];
}

export const navigation: NavigationGroup[] = [
  {
    title: 'Main',
    items: [
      {
        label: 'Dashboard',
        description: 'Monitor your telemedicine platform',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
      {
        label: 'Sessions',
        description: 'Track live consultations',
        href: '/sessions',
        icon: CalendarDays,
      },
    ],
  },

  {
    title: 'Clinical',
    items: [
      {
        label: 'Experts',
        description: 'Manage specialists',
        href: '/experts',
        icon: MonitorCheck,
      },
      {
        label: 'Operators',
        description: 'Manage operators',
        href: '/operators',
        icon: Users,
      },
    ],
  },

  {
    title: 'Admin',
    items: [
      {
        label: 'Settings',
        description: 'Workspace configuration',
        href: '/settings',
        icon: Settings,
      },
    ],
  },
];

export const navigationItems = navigation.flatMap((group) => group.items);
