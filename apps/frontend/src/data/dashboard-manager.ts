import {
  Activity,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';

export const managerMetrics = [
  {
    managerMetricId: 1,
    title: "Today's Cases",
    value: 36,
    subtitle: 'New and active',
    icon: ClipboardList,
    trend: {
      direction: 'up' as const,
      value: '+8%',
    },
    data: [8, 9, 10, 12, 11, 13, 14],
  },
  {
    managerMetricId: 2,
    title: 'Pending Assignment',
    value: 9,
    subtitle: 'Need experts',
    icon: UserPlus,
    trend: {
      direction: 'down' as const,
      value: '-12%',
    },
    data: [12, 11, 10, 9, 8, 10, 9],
  },
  {
    managerMetricId: 3,
    title: 'In Review',
    value: 14,
    subtitle: 'Awaiting sign-off',
    icon: Activity,
    data: [6, 9, 10, 14, 12, 15, 14],
  },
  {
    managerMetricId: 4,
    title: 'Overdue',
    value: 4,
    subtitle: 'Needs escalation',
    icon: CheckCircle2,
    trend: {
      direction: 'up' as const,
      value: '+2',
    },
    data: [2, 3, 3, 4, 4, 4, 4],
  },
];

export const managerQuickActions = [
  {
    managerActionId: 1,
    title: 'Assign Expert',
    description: 'Resolve unassigned cases fast',
    href: '#',
    icon: UserPlus,
  },
  {
    managerActionId: 2,
    title: 'Review Workload',
    description: 'Balance active cases',
    href: '#',
    icon: LayoutDashboard,
  },
  {
    managerActionId: 3,
    title: 'TAT Insights',
    description: 'Monitor turnaround time',
    href: '#',
    icon: ShieldCheck,
  },
  {
    managerActionId: 4,
    title: 'Team Members',
    description: 'Manage operational roles',
    href: '#',
    icon: Users,
  },
];

export const unassignedCases = [
  {
    caseId: 1,
    title: 'Case #1023',
    description: 'Chest X-ray',
    priority: 'High',
  },
  {
    caseId: 2,
    title: 'Case #1024',
    description: 'CT Head',
    priority: 'Normal',
  },
  {
    caseId: 3,
    title: 'Case #1025',
    description: 'MRI Brain',
    priority: 'Urgent',
  },
];

export const expertWorkload = [
  {
    workloadId: 1,
    name: 'Dr. Ahmed',
    active: 8,
    note: 'Good balance',
    warning: false,
  },
  {
    workloadId: 2,
    name: 'Dr. Musa',
    active: 2,
    note: 'Light load',
    warning: false,
  },
  {
    workloadId: 3,
    name: 'Dr. Fatima',
    active: 11,
    note: 'High load',
    warning: true,
  },
];

export const turnaroundStats = {
  today: '42m',
  week: '51m',
  exceedingTarget: 4,
};

export const managerTeamMembers = [
  {
    memberId: 1,
    name: 'Aisha Bello',
    role: 'Operator',
    organization: 'UDUTH',
    status: 'online' as const,
  },
  {
    memberId: 2,
    name: 'Michael Okpara',
    role: 'Expert',
    organization: 'LUTH',
    status: 'busy' as const,
  },
  {
    memberId: 3,
    name: 'Chinelo',
    role: 'Operator',
    organization: 'ABUTH',
    status: 'away' as const,
  },
];
