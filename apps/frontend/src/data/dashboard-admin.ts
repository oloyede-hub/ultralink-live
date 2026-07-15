import {
  Activity,
  Building2,
  Database,
  ShieldCheck,
  UserPlus,
  Building,
  Users,
  BarChart3,
  Settings,
  FileSearch,
} from 'lucide-react';

export const adminMetrics = [
  {
    adminMetricId: 1,
    title: 'Connected Hospitals',
    value: 18,
    subtitle: '2 added this month',
    icon: Building2,
    trend: {
      direction: 'up' as const,
      value: '+2',
    },
    data: [10, 15, 8, 12, 20, 18, 25],
  },
  {
    adminMetricId: 2,
    title: 'Registered Users',
    value: 426,
    subtitle: 'Experts & Operators',
    icon: Users,
    data: [10, 15, 8, 12, 20, 18, 25],
  },
  {
    adminMetricId: 3,
    title: 'Live Consultations',
    value: 23,
    subtitle: 'Across all hospitals',
    icon: Activity,
    data: [10, 15, 8, 12, 20, 18, 25],
  },
  {
    adminMetricId: 4,
    title: 'System Uptime',
    value: '99.98%',
    subtitle: 'Last 30 days',
    icon: ShieldCheck,
    data: [10, 15, 8, 12, 20, 18, 25],
  },
];

export const adminQuickActions = [
  {
    adminActionId: 1,
    title: 'Add Hospital',
    description: 'Register a new hospital',
    href: '#',
    icon: Building,
  },
  {
    adminActionId: 2,
    title: 'Invite User',
    description: 'Create platform account',
    href: '#',
    icon: UserPlus,
  },
  {
    adminActionId: 3,
    title: 'Platform Reports',
    description: 'Analytics & exports',
    href: '#',
    icon: BarChart3,
  },
  {
    adminActionId: 4,
    title: 'System Settings',
    description: 'Platform configuration',
    href: '#',
    icon: Settings,
  },
];

export const hospitalActivity = [
  {
    activityId: 1,
    name: 'UDUTH',
    description: '14 consultations today',
    time: 'Live',
  },
  {
    activityId: 2,
    name: 'LUTH',
    description: '8 consultations today',
    time: 'Live',
  },
  {
    activityId: 3,
    name: 'ABUTH',
    description: '5 consultations today',
    time: 'Live',
  },
];

export const onlineUsers = [
  {
    presenceId: 1,
    name: 'Dr. Ibrahim Musa',
    role: 'Radiologist',
    organization: 'UDUTH',
    status: 'online' as const,
  },
  {
    presenceId: 2,
    name: 'Sarah Bello',
    role: 'Operator',
    organization: 'LUTH',
    status: 'online' as const,
  },
  {
    presenceId: 3,
    name: 'James Yusuf',
    role: 'Administrator',
    organization: 'Platform',
    status: 'busy' as const,
  },
];

export const platformAlerts = [
  {
    notificationId: 1,
    title: 'Storage Warning',
    description: 'Storage usage reached 82%',
    time: '15 mins ago',
    unread: true,
  },
  {
    notificationId: 2,
    title: 'New Hospital Registered',
    description: 'Federal Medical Centre joined UltraLink',
    time: '2 hours ago',
  },
];

export const auditLogs = [
  {
    fileId: 1,
    name: 'User Login Audit',
    size: '1.4 MB',
    uploadedBy: 'System',
    uploadedAt: 'Today 08:45',
  },
  {
    fileId: 2,
    name: 'Consultation Report',
    size: '3.1 MB',
    uploadedBy: 'Platform',
    uploadedAt: 'Today 09:10',
  },
];
