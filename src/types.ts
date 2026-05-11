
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

/**
 * 任务优先级枚举
 */
export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

/**
 * 任务状态枚举（看板列状态）
 */
export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  REVIEW = 'review',
  DONE = 'done'
}

/**
 * 任务标签类型
 */
export interface TaskTag {
  id: string;
  name: string;
  color: string;
}

/**
 * 任务接口
 */
export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId?: string;
  assigneeName?: string;
  dueDate: string;
  tags: TaskTag[];
  createdAt: string;
  updatedAt: string;
  order: number;
}

/**
 * 日程事件类型枚举
 */
export enum ScheduleEventType {
  SHOOTING = 'shooting',
  MEETING = 'meeting',
  REVIEW = 'review',
  DEADLINE = 'deadline',
  OTHER = 'other'
}

/**
 * 日程事件接口
 */
export interface ScheduleEvent {
  id: string;
  projectId?: string;
  title: string;
  description: string;
  type: ScheduleEventType;
  startDate: string;
  endDate: string;
  location?: string;
  reminder?: boolean;
  reminderMinutes?: number;
  createdAt: string;
}

/**
 * 待办事项接口
 */
export interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string;
  priority: TaskPriority;
  createdAt: string;
  category?: string;
}

/**
 * 提醒通知接口
 */
export interface ReminderNotification {
  id: string;
  taskId?: string;
  eventId?: string;
  title: string;
  message: string;
  type: 'task' | 'event';
  dueDate: string;
  read: boolean;
}
