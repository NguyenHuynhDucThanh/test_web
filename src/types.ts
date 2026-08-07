export interface Department {
  id: string;
  name: string;
  manager: string;
  staffCount: number;
  targetSpeed: number; // percentage, e.g. 85%
  actualSpeed: number; // percentage, e.g. 70%
  status: 'on-track' | 'warning' | 'danger';
  lackOfStaff: boolean;
}

export interface Task {
  id: string;
  title: string;
  assigneeId: string;
  assignee?: string; // resolved display name
  departmentId: string;
  status: 'todo' | 'in-progress' | 'completed' | 'blocked';
  speed: 'fast' | 'normal' | 'slow';
  issueDescription?: string;
  lackOfStaff?: boolean;
}

export interface DailyReport {
  id: string;
  date: string;
  reporterId: string;
  reporterName?: string; // resolved display name
  departmentId: string;
  doneToday: string;
  plannedTomorrow: string;
  blockers: string;
  resourceStatus: 'adequate' | 'lacking' | 'excess';
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderRole: string;
  content: string;
  timestamp: string;
  channel: string; // 'global', 'tech', 'sales', etc.
  fileName?: string;
  fileType?: string;
  fileData?: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: 'employee' | 'manager' | 'ceo';
  departmentId?: string;
  isFirstLogin?: boolean;
}
