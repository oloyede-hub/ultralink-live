import {
  Activity,
  BarChart3,
  BriefcaseMedical,
  Crown,
  LayoutList,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';

export const ownerMetrics = [
  {
    ownerMetricId: 1,
    title: 'Total Cases',
    value: '1,284',
    subtitle: 'All active cases',
    icon: LayoutList,
    trend: {
      direction: 'up' as const,
      value: '+4.8%',
    },
    data: [12, 18, 24, 30, 22, 28, 34],
  },
  {
    ownerMetricId: 2,
    title: 'Pending Cases',
    value: '78',
    subtitle: 'Needs attention',
    icon: Activity,
    trend: {
      direction: 'down' as const,
      value: '-6%',
    },
    data: [14, 16, 13, 20, 18, 21, 19],
  },
  {
    ownerMetricId: 3,
    title: 'Active Experts',
    value: 8,
    subtitle: 'Currently assigned',
    icon: Users,
    trend: {
      direction: 'up' as const,
      value: '+2',
    },
    data: [5, 6, 7, 7, 6, 8, 8],
  },
  {
    ownerMetricId: 4,
    title: 'Active Operators',
    value: 5,
    subtitle: 'Handling intake',
    icon: UserCheck,
    data: [4, 4, 5, 5, 5, 5, 5],
  },
];

export const ownerQuickActions = [
  {
    ownerActionId: 1,
    title: 'Create Case',
    description: 'Create a clinical case and collaborate',
    href: '/dashboard/create-case',
    icon: BriefcaseMedical,
  },
  {
    ownerActionId: 2,
    title: 'Manage Members',
    description: 'View and update team roles',
    href: 'dashboard/manage-members',
    icon: UserCheck,
  },
  // {
  //   ownerActionId: 3,
  //   title: 'Invite Member',
  //   description: 'Add a new expert or operator',
  //   href: '#',
  //   icon: Crown,
  // },
  {
    ownerActionId: 3,
    title: 'Workspace Settings',
    description: 'Update workspace details',
    href: '#',
    icon: Settings,
  },
  {
    ownerActionId: 4,
    title: 'Organization Profile',
    description: 'Edit workspace branding',
    href: '#',
    icon: BarChart3,
  },
];

export const ownerWorkflowStages = [
  {
    workflowId: 1,
    stage: 'Incoming',
    value: 214,
    progress: 100,
  },
  {
    workflowId: 2,
    stage: 'Assigned',
    value: 172,
    progress: 80,
  },
  {
    workflowId: 3,
    stage: 'In Review',
    value: 54,
    progress: 40,
  },
  {
    workflowId: 4,
    stage: 'Reported',
    value: 38,
    progress: 22,
  },
  {
    workflowId: 5,
    stage: 'Completed',
    value: 906,
    progress: 92,
  },
];

export const ownerTeamTotals = {
  experts: 8,
  operators: 5,
  active: 11,
  offline: 2,
};

export const ownerTeamWorkload = [
  {
    memberId: 1,
    name: 'Dr. Ahmed',
    role: 'Expert',
    cases: 7,
    capacity: 90,
  },
  {
    memberId: 2,
    name: 'Dr. Musa',
    role: 'Expert',
    cases: 3,
    capacity: 45,
  },
  {
    memberId: 3,
    name: 'Dr. Ali',
    role: 'Expert',
    cases: 9,
    capacity: 100,
  },
];

export const ownerRecentActivity = [
  {
    activityId: 1,
    name: 'Ahmed',
    description: 'joined the workspace',
    time: '10 mins ago',
  },
  {
    activityId: 2,
    name: 'Operator',
    description: 'assigned case #123',
    time: '35 mins ago',
  },
  {
    activityId: 3,
    name: 'Dr. Musa',
    description: 'completed report #119',
    time: '1 hour ago',
  },
  {
    activityId: 4,
    name: 'Manager',
    description: 'invited a new expert',
    time: '2 hours ago',
  },
];
