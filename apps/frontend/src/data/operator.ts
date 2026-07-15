import {
  CalendarDays,
  Upload,
  UserPlus,
  Users,
  Video,
  UserCheck,
  Clock,
  FolderOpen,
} from 'lucide-react';

export const operatorMetrics = [
  {
    operatorMetricId: 1,
    title: 'Waiting Patients',
    value: 12,
    subtitle: 'Awaiting assignment',
    icon: Clock,
    trend: {
      direction: 'down' as const,
      value: '-8%',
    },
    data: [10, 15, 8, 12, 20, 18, 25],
  },
  {
    operatorMetricId: 2,
    title: 'Live Consultations',
    value: 6,
    subtitle: 'Currently active',
    icon: Video,
    data: [10, 15, 8, 12, 20, 18, 25],
  },
  {
    operatorMetricId: 3,
    title: 'Experts Online',
    value: 18,
    subtitle: 'Available now',
    icon: UserCheck,
    data: [10, 15, 8, 12, 20, 18, 25],
  },
  {
    operatorMetricId: 4,
    title: 'Pending Uploads',
    value: 4,
    subtitle: 'Imaging awaiting review',
    icon: FolderOpen,
    data: [10, 15, 8, 12, 20, 18, 25],
  },
];

export const operatorQuickActions = [
  {
    operatorActionId: 1,
    title: 'Register Patient',
    description: 'Create a new patient record',
    href: '#',
    icon: UserPlus,
  },
  {
    operatorActionId: 2,
    title: 'Create Consultation',
    description: 'Assign a patient to an expert',
    href: '#',
    icon: Video,
  },
  {
    operatorActionId: 3,
    title: 'Upload Imaging',
    description: 'Upload DICOM or documents',
    href: '#',
    icon: Upload,
  },
  {
    operatorActionId: 4,
    title: "Today's Schedule",
    description: 'View scheduled consultations',
    href: '#',
    icon: CalendarDays,
  },
];

export const waitingPatients = [
  {
    activityId: 1,
    name: 'Amina Yusuf',
    description: 'Awaiting Radiologist',
    time: '5 mins',
  },
  {
    activityId: 2,
    name: 'John Bello',
    description: 'MRI uploaded',
    time: '12 mins',
  },
  {
    activityId: 3,
    name: 'Fatima Musa',
    description: 'Emergency consultation',
    time: '20 mins',
  },
];

export const expertPresence = [
  {
    presenceId: 1,
    name: 'Dr. Ibrahim Musa',
    role: 'Radiologist',
    organization: 'UDUTH',
    status: 'online' as const,
  },
  {
    presenceId: 2,
    name: 'Dr. Grace Okoro',
    role: 'Cardiologist',
    organization: 'LUTH',
    status: 'consulting' as const,
  },
  {
    presenceId: 3,
    name: 'Dr. Ahmed Ali',
    role: 'Neurologist',
    organization: 'ABUTH',
    status: 'busy' as const,
  },
];

export const operatorNotifications = [
  {
    notificationId: 1,
    title: 'Patient Uploaded Imaging',
    description: 'Chest CT successfully uploaded.',
    time: '3 mins ago',
    unread: true,
  },
  {
    notificationId: 2,
    title: 'Expert Accepted Consultation',
    description: 'Dr. Ibrahim accepted Case #210.',
    time: '15 mins ago',
  },
];

export const uploadedFiles = [
  {
    fileId: 1,
    name: 'Chest_CT.dcm',
    size: '24 MB',
    uploadedBy: 'Amina Yusuf',
    uploadedAt: 'Today, 10:15 AM',
  },
  {
    fileId: 2,
    name: 'MRI_Report.pdf',
    size: '1.3 MB',
    uploadedBy: 'John Bello',
    uploadedAt: 'Today, 9:40 AM',
  },
];
