import { CalendarDays, FileText, Sparkles, Stethoscope, Users, Video } from 'lucide-react';

export const expertMetrics = [
  {
    metricId: 1,
    title: 'Active Consultations',
    value: 4,
    subtitle: '2 starting soon',
    icon: Video,
    trend: {
      direction: 'up' as const,
      value: '+12%',
    },
    data: [10, 15, 8, 12, 20, 18, 25],
  },

  {
    metricId: 2,
    title: 'Pending Reports',
    value: 9,
    subtitle: 'Awaiting completion',
    icon: FileText,
    data: [10, 15, 8, 12, 20, 18, 25],
  },

  {
    metricId: 3,
    title: 'AI Analyses',
    value: 17,
    subtitle: 'Ready for review',
    icon: Sparkles,
    data: [10, 15, 8, 12, 20, 18, 25],
  },

  {
    metricId: 4,
    title: 'Patients Today',
    value: 14,
    subtitle: 'Scheduled',
    icon: Users,
    data: [10, 15, 8, 12, 20, 18, 25],
  },
];

export const expertQuickActions = [
  {
    actionId: 1,
    title: 'Join Consultation',
    description: 'Connect with your patient',
    href: '#',
    icon: Video,
  },

  {
    actionId: 2,
    title: 'View Schedule',
    description: "Today's appointments",
    href: '#',
    icon: CalendarDays,
  },

  {
    actionId: 3,
    title: 'Upload Report',
    description: 'Submit diagnosis',
    href: '#',
    icon: FileText,
  },

  {
    actionId: 4,
    title: 'Patient Records',
    description: 'Previous consultations',
    href: '#',
    icon: Stethoscope,
  },
];

export const upcomingConsultations = [
  {
    consultationId: 1,
    name: 'Patient #001',
    description: 'Chest X-ray consultation',
    time: '09:30 AM',
  },

  {
    consultationId: 2,
    name: 'Patient #002',
    description: 'Brain MRI review',
    time: '11:00 AM',
  },

  {
    consultationId: 3,
    name: 'Patient #003',
    description: 'Emergency trauma case',
    time: '02:00 PM',
  },
];

export const recentActivities = [
  {
    activityId: 1,
    name: 'You',
    description: 'completed consultation with Patient #142',
    time: '25 mins ago',
  },

  {
    activityId: 2,
    name: 'AI Assistant',
    description: 'generated preliminary findings',
    time: '48 mins ago',
  },

  {
    activityId: 3,
    name: 'Operator',
    description: 'uploaded imaging files',
    time: '1 hour ago',
  },
];

export const notifications = [
  {
    notificationId: 1,
    title: 'New Consultation',
    description: 'UDUTH assigned a new emergency case.',
    time: '2 mins ago',
    unread: true,
  },

  {
    notificationId: 2,
    title: 'AI Analysis Complete',
    description: 'Chest CT analysis is ready.',
    time: '15 mins ago',
  },

  {
    notificationId: 3,
    title: 'Schedule Updated',
    description: 'One consultation has been moved.',
    time: '1 hour ago',
  },
];

export const aiSuggestions = [
  {
    suggestionId: 1,
    title: 'Chest X-ray #024',
    description: 'Possible lower-lobe pneumonia detected with 96.4% confidence.',
  },

  {
    suggestionId: 2,
    title: 'Brain MRI #119',
    description: 'Possible ischemic changes detected.',
  },
];
