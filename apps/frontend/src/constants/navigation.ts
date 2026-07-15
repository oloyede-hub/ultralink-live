import {
  LayoutDashboard,
  MessageSquare,
  Video,
  CalendarDays,
  Building2,
  Users,
  FolderOpen,
  Bot,
  ChartColumn,
  Plug,
  Settings,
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
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        description: 'Workspace overview',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
    ],
  },

  {
    title: 'Collaboration',
    items: [
      {
        label: 'Messages',
        description: 'Team conversations',
        href: '/messages',
        icon: MessageSquare,
        badge: 8,
      },
      {
        label: 'Meetings',
        description: 'Live meetings and calls',
        href: '/meetings',
        icon: Video,
      },
      {
        label: 'Calendar',
        description: 'Upcoming events',
        href: '/calendar',
        icon: CalendarDays,
      },
    ],
  },

  {
    title: 'Workspace',
    items: [
      {
        label: 'Workspaces',
        description: 'Manage workspaces',
        href: '/workspaces',
        icon: Building2,
      },
      {
        label: 'People',
        description: 'Team members',
        href: '/people',
        icon: Users,
      },
      {
        label: 'Files',
        description: 'Shared documents',
        href: '/files',
        icon: FolderOpen,
      },
    ],
  },

  {
    title: 'Insights',
    items: [
      {
        label: 'AI Assistant',
        description: 'AI productivity tools',
        href: '/ai',
        icon: Bot,
        badge: 'Beta',
      },
      {
        label: 'Analytics',
        description: 'Workspace analytics',
        href: '/analytics',
        icon: ChartColumn,
      },
    ],
  },

  {
    title: 'Administration',
    items: [
      {
        label: 'Integrations',
        description: 'Connected services',
        href: '/integrations',
        icon: Plug,
      },
      {
        label: 'Settings',
        description: 'Workspace settings',
        href: '/settings',
        icon: Settings,
      },
    ],
  },
];

export const navigationItems = navigation.flatMap((group) => group.items);
