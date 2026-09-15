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
  FilePlus2,
  type LucideIcon,
} from 'lucide-react';
import { WORKSPACE_ROLE } from './app';
import type { MemberRole } from '@/features/workspace/workspace-role';

const allMembers = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.MANAGER,
  WORKSPACE_ROLE.OPERATOR,
  WORKSPACE_ROLE.EXPERT,
] as const;
const caseCreators = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.MANAGER,
  WORKSPACE_ROLE.OPERATOR,
] as const;
const managers = [WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.MANAGER] as const;
const owners = [WORKSPACE_ROLE.OWNER] as const;

export interface NavigationItem {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  roles: readonly MemberRole[];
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
        roles: allMembers,
      },
    ],
  },

  {
    title: 'Clinical',
    items: [
      {
        label: 'Clinical Cases',
        description: 'Manage cases and assigned experts',
        href: '/dashboard/cases',
        icon: FolderOpen,
        roles: allMembers,
      },
      {
        label: 'Live Collaboration',
        description: 'Sessions and expert collaboration',
        href: '/dashboard/live-collaboration',
        icon: Video,
        roles: allMembers,
      },
      {
        label: 'Calendar',
        description: 'Upcoming events',
        href: '/calendar',
        icon: CalendarDays,
        roles: allMembers,
      },
      {
        label: 'Create Clinical Case',
        description: 'Create a case in this workspace',
        href: '/dashboard/create-case',
        icon: FilePlus2,
        roles: caseCreators,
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
        roles: allMembers,
        badge: 8,
      },
      {
        label: 'Meetings',
        description: 'Live meetings and calls',
        href: '/meetings',
        icon: Video,
        roles: allMembers,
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
        roles: owners,
      },
      {
        label: 'People',
        description: 'Team members',
        href: '/people',
        icon: Users,
        roles: allMembers,
      },
      {
        label: 'Files',
        description: 'Shared documents',
        href: '/files',
        icon: FolderOpen,
        roles: caseCreators,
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
        roles: allMembers,
        badge: 'Beta',
      },
      {
        label: 'Analytics',
        description: 'Workspace analytics',
        href: '/analytics',
        icon: ChartColumn,
        roles: managers,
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
        roles: owners,
      },
      {
        label: 'Settings',
        description: 'Workspace settings',
        href: '/settings',
        icon: Settings,
        roles: owners,
      },
    ],
  },
];

export const navigationItems = navigation.flatMap((group) => group.items);

export function getNavigationForRole(role: MemberRole | undefined): NavigationGroup[] {
  if (!role) return [];
  return navigation
    .map((group) => ({ ...group, items: group.items.filter((item) => item.roles.includes(role)) }))
    .filter((group) => group.items.length > 0);
}
