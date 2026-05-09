/** 用户版本枚举，区分不同套餐权限 */
export enum UserVersion {
  BASIC = 'BASIC',
  PRO = 'PRO',
  ENTERPRISE = 'ENTERPRISE'
}

/** 用户信息接口 */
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

/** 剧本角色接口 */
export interface Character {
  id: string;
  name: string;
  role: string;
}

/** 团队成员接口 */
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: '导演' | '编剧' | '制片人' | '后期' | '组长';
  status: 'Active' | 'Idle' | 'Pending';
  joinDate: string;
  avatar: string;
}

/** 品牌信息接口 */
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

/** 项目接口 */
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

/** 剧本版本接口 */
export interface ScriptVersion {
  id: string;
  content: string;
  timestamp: string;
  note: string;
}

/** 数据指标接口 */
export interface DataMetric {
  label: string;
  value: number;
  change: number;
  type: 'up' | 'down';
}

/** 看板列状态类型：待办 / 进行中 / 已完成 */
export type KanbanColumnStatus = 'todo' | 'inProgress' | 'done';

/** 任务优先级类型 */
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

/** 看板任务接口，用于项目任务的看板视图管理 */
export interface KanbanTask {
  id: string;
  title: string;
  description: string;
  columnStatus: KanbanColumnStatus;
  priority: TaskPriority;
  assignee: string;
  dueDate: string;
  tags: string[];
  createdAt: string;
  order: number;
}

/** 日程事件接口，用于安排拍摄/会议/评审等日程 */
export interface ScheduleEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  type: 'shooting' | 'meeting' | 'review' | 'other';
  location: string;
  description: string;
  color: string;
}

/** 待办事项接口，用于个人待办清单管理 */
export interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  priority: TaskPriority;
  dueDate: string;
  createdAt: string;
  category: string;
}

/** 截止日期提醒接口，关联任务或待办，在到期前自动生成 */
export interface DeadlineReminder {
  id: string;
  taskId?: string;
  todoId?: string;
  title: string;
  dueDate: string;
  isRead: boolean;
  remindAt: string;
}
