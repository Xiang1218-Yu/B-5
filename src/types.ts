
export enum UserVersion {
  BASIC = 'BASIC',
  PRO = 'PRO',
  ENTERPRISE = 'ENTERPRISE'
}

export interface User {
  id: string;
  username: string;
  avatar: string;
  version: UserVersion;
  tokenQuota: {
    used: number;
    total: number;
  };
}

export interface Character {
  id: string;
  name: string;
  role: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: '导演' | '编剧' | '制片人' | '后期' | '组长';
  status: 'Active' | 'Idle' | 'Pending';
  joinDate: string;
  avatar: string;
}

export interface Brand {
  id: string;
  name: string;
  slogan: string;
  logo: string;
  primaryColor: string;
  secondaryColor: string;
  projectCount: number;
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  content?: string;
  script_dialogue?: string;
  script_action?: string;
  script_camera?: string;
  characters?: Character[];
  status: 'planning' | 'shooting' | 'post-production' | 'completed';
  updatedAt: string;
  author: string;
}

export interface ScriptVersion {
  id: string;
  content: string;
  timestamp: string;
  note: string;
}

export interface DataMetric {
  label: string;
  value: number;
  change: number;
  type: 'up' | 'down';
}

// 任务优先级
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

// 任务状态（看板列）
export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'done';

// 任务类型
export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  projectId?: string;
  projectTitle?: string;
  assignee?: string;
  dueDate?: string;
  createdAt: string;
  completedAt?: string;
  tags?: string[];
}

// 日程事件类型
export interface ScheduleEvent {
  id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  projectId?: string;
  projectTitle?: string;
  type: 'shooting' | 'meeting' | 'deadline' | 'other';
  reminder?: number;
}

// 待办事项类型
export interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
  dueDate?: string;
  category?: string;
}

// 提醒类型
export interface Reminder {
  id: string;
  title: string;
  message: string;
  dueDate: string;
  isUrgent: boolean;
  isRead: boolean;
  type: 'task' | 'schedule' | 'todo';
  relatedId: string;
}
