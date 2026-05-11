import {
  Task,
  TaskStatus,
  TaskPriority,
  ScheduleEvent,
  ScheduleEventType,
  TodoItem,
  ReminderNotification,
  TaskTag
} from '@/types';

/**
 * 获取任务优先级对应的颜色配置
 * @param priority 任务优先级
 * @returns 颜色配置对象
 */
export const getPriorityColor = (priority: TaskPriority): { bg: string; text: string; border: string } => {
  const colors = {
    [TaskPriority.LOW]: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
    [TaskPriority.MEDIUM]: { bg: 'bg-blue-100', text: 'text-blue-600', border: 'border-blue-200' },
    [TaskPriority.HIGH]: { bg: 'bg-amber-100', text: 'text-amber-600', border: 'border-amber-200' },
    [TaskPriority.URGENT]: { bg: 'bg-rose-100', text: 'text-rose-600', border: 'border-rose-200' }
  };
  return colors[priority];
};

/**
 * 获取任务优先级的中文标签
 * @param priority 任务优先级
 * @returns 中文标签
 */
export const getPriorityLabel = (priority: TaskPriority): string => {
  const labels = {
    [TaskPriority.LOW]: '低',
    [TaskPriority.MEDIUM]: '中',
    [TaskPriority.HIGH]: '高',
    [TaskPriority.URGENT]: '紧急'
  };
  return labels[priority];
};

/**
 * 获取任务状态的中文标签
 * @param status 任务状态
 * @returns 中文标签
 */
export const getStatusLabel = (status: TaskStatus): string => {
  const labels = {
    [TaskStatus.TODO]: '待办',
    [TaskStatus.IN_PROGRESS]: '进行中',
    [TaskStatus.REVIEW]: '审核中',
    [TaskStatus.DONE]: '已完成'
  };
  return labels[status];
};

/**
 * 获取日程事件类型的中文标签
 * @param type 日程事件类型
 * @returns 中文标签
 */
export const getEventTypeLabel = (type: ScheduleEventType): string => {
  const labels = {
    [ScheduleEventType.SHOOTING]: '拍摄',
    [ScheduleEventType.MEETING]: '会议',
    [ScheduleEventType.REVIEW]: '评审',
    [ScheduleEventType.DEADLINE]: '截止日',
    [ScheduleEventType.OTHER]: '其他'
  };
  return labels[type];
};

/**
 * 获取日程事件类型对应的颜色
 * @param type 日程事件类型
 * @returns 颜色配置对象
 */
export const getEventTypeColor = (type: ScheduleEventType): { bg: string; text: string } => {
  const colors = {
    [ScheduleEventType.SHOOTING]: { bg: 'bg-violet-500', text: 'text-violet-500' },
    [ScheduleEventType.MEETING]: { bg: 'bg-blue-500', text: 'text-blue-500' },
    [ScheduleEventType.REVIEW]: { bg: 'bg-amber-500', text: 'text-amber-500' },
    [ScheduleEventType.DEADLINE]: { bg: 'bg-rose-500', text: 'text-rose-500' },
    [ScheduleEventType.OTHER]: { bg: 'bg-slate-500', text: 'text-slate-500' }
  };
  return colors[type];
};

/**
 * 按状态分组任务
 * @param tasks 任务列表
 * @returns 按状态分组的任务对象
 */
export const groupTasksByStatus = (tasks: Task[]): Record<TaskStatus, Task[]> => {
  const grouped: Record<TaskStatus, Task[]> = {
    [TaskStatus.TODO]: [],
    [TaskStatus.IN_PROGRESS]: [],
    [TaskStatus.REVIEW]: [],
    [TaskStatus.DONE]: []
  };

  tasks.forEach(task => {
    if (grouped[task.status]) {
      grouped[task.status].push(task);
    }
  });

  Object.values(grouped).forEach(group => {
    group.sort((a, b) => a.order - b.order);
  });

  return grouped;
};

/**
 * 检查任务是否即将到期
 * @param dueDate 截止日期
 * @param hoursThreshold 小时阈值
 * @returns 是否即将到期
 */
export const isTaskDueSoon = (dueDate: string, hoursThreshold: number = 24): boolean => {
  const now = new Date();
  const due = new Date(dueDate);
  const diffHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
  return diffHours > 0 && diffHours <= hoursThreshold;
};

/**
 * 检查任务是否已逾期
 * @param dueDate 截止日期
 * @returns 是否已逾期
 */
export const isTaskOverdue = (dueDate: string): boolean => {
  const now = new Date();
  const due = new Date(dueDate);
  return due < now;
};

/**
 * 格式化日期为显示字符串
 * @param dateStr 日期字符串
 * @param format 格式类型
 * @returns 格式化后的日期字符串
 */
export const formatDate = (dateStr: string, format: 'short' | 'long' | 'time' | 'full' = 'short'): string => {
  const date = new Date(dateStr);
  
  if (format === 'short') {
    return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
  }
  if (format === 'long') {
    return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
  }
  if (format === 'time') {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * 获取某月的所有日期
 * @param year 年份
 * @param month 月份 (0-11)
 * @returns 日期数组
 */
export const getDaysInMonth = (year: number, month: number): Date[] => {
  const days: Date[] = [];
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startPadding = firstDay.getDay();
  
  for (let i = startPadding - 1; i >= 0; i--) {
    days.push(new Date(year, month, -i));
  }
  
  for (let i = 1; i <= lastDay.getDate(); i++) {
    days.push(new Date(year, month, i));
  }
  
  const endPadding = 42 - days.length;
  for (let i = 1; i <= endPadding; i++) {
    days.push(new Date(year, month + 1, i));
  }
  
  return days;
};

/**
 * 获取指定日期的所有日程事件
 * @param events 日程事件列表
 * @param date 目标日期
 * @returns 该日期的日程事件
 */
export const getEventsForDate = (events: ScheduleEvent[], date: Date): ScheduleEvent[] => {
  const dateStr = date.toISOString().split('T')[0];
  return events.filter(event => {
    const eventStart = event.startDate.split('T')[0];
    const eventEnd = event.endDate.split('T')[0];
    return dateStr >= eventStart && dateStr <= eventEnd;
  });
};

/**
 * 生成任务截止日期提醒
 * @param tasks 任务列表
 * @returns 提醒通知列表
 */
export const generateTaskReminders = (tasks: Task[]): ReminderNotification[] => {
  const reminders: ReminderNotification[] = [];
  const now = new Date();

  tasks.forEach(task => {
    if (task.status === TaskStatus.DONE) return;

    const dueDate = new Date(task.dueDate);
    const diffHours = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours <= 0) {
      reminders.push({
        id: `reminder-${task.id}`,
        taskId: task.id,
        title: '任务已逾期',
        message: `任务「${task.title}」已超过截止日期`,
        type: 'task',
        dueDate: task.dueDate,
        read: false
      });
    } else if (diffHours <= 24) {
      reminders.push({
        id: `reminder-${task.id}`,
        taskId: task.id,
        title: '任务即将截止',
        message: `任务「${task.title}」将在 ${Math.round(diffHours)} 小时后截止`,
        type: 'task',
        dueDate: task.dueDate,
        read: false
      });
    }
  });

  return reminders;
};

/**
 * 生成日程事件提醒
 * @param events 日程事件列表
 * @returns 提醒通知列表
 */
export const generateEventReminders = (events: ScheduleEvent[]): ReminderNotification[] => {
  const reminders: ReminderNotification[] = [];
  const now = new Date();

  events.forEach(event => {
    if (!event.reminder) return;

    const startDate = new Date(event.startDate);
    const reminderMinutes = event.reminderMinutes || 30;
    const reminderTime = new Date(startDate.getTime() - reminderMinutes * 60 * 1000);
    const diffMinutes = (reminderTime.getTime() - now.getTime()) / (1000 * 60);

    if (diffMinutes >= 0 && diffMinutes <= 60) {
      reminders.push({
        id: `event-reminder-${event.id}`,
        eventId: event.id,
        title: '日程提醒',
        message: `「${event.title}」将在 ${reminderMinutes} 分钟后开始`,
        type: 'event',
        dueDate: event.startDate,
        read: false
      });
    }
  });

  return reminders;
};

/**
 * 按分类分组待办事项
 * @param todos 待办事项列表
 * @returns 按分类分组的待办事项
 */
export const groupTodosByCategory = (todos: TodoItem[]): Record<string, TodoItem[]> => {
  const grouped: Record<string, TodoItem[]> = {};

  todos.forEach(todo => {
    const category = todo.category || '未分类';
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push(todo);
  });

  return grouped;
};

/**
 * 计算待办事项完成率
 * @param todos 待办事项列表
 * @returns 完成率百分比
 */
export const calculateTodoCompletionRate = (todos: TodoItem[]): number => {
  if (todos.length === 0) return 0;
  const completed = todos.filter(t => t.completed).length;
  return Math.round((completed / todos.length) * 100);
};

/**
 * 创建新任务
 * @param partialTask 部分任务数据
 * @returns 完整的任务对象
 */
export const createNewTask = (partialTask: Partial<Task>): Task => {
  const now = new Date().toISOString();
  return {
    id: String(Date.now()),
    projectId: partialTask.projectId || '',
    title: partialTask.title || '新任务',
    description: partialTask.description || '',
    status: partialTask.status || TaskStatus.TODO,
    priority: partialTask.priority || TaskPriority.MEDIUM,
    assigneeId: partialTask.assigneeId,
    assigneeName: partialTask.assigneeName,
    dueDate: partialTask.dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    tags: partialTask.tags || [],
    createdAt: now,
    updatedAt: now,
    order: partialTask.order || 0
  };
};

/**
 * 创建新日程事件
 * @param partialEvent 部分日程数据
 * @returns 完整的日程事件对象
 */
export const createNewEvent = (partialEvent: Partial<ScheduleEvent>): ScheduleEvent => {
  const now = new Date().toISOString();
  const startDate = partialEvent.startDate || new Date().toISOString();
  return {
    id: String(Date.now()),
    projectId: partialEvent.projectId,
    title: partialEvent.title || '新日程',
    description: partialEvent.description || '',
    type: partialEvent.type || ScheduleEventType.OTHER,
    startDate,
    endDate: partialEvent.endDate || startDate,
    location: partialEvent.location,
    reminder: partialEvent.reminder || false,
    reminderMinutes: partialEvent.reminderMinutes || 30,
    createdAt: now
  };
};

/**
 * 创建新待办事项
 * @param partialTodo 部分待办数据
 * @returns 完整的待办事项对象
 */
export const createNewTodo = (partialTodo: Partial<TodoItem>): TodoItem => {
  return {
    id: String(Date.now()),
    title: partialTodo.title || '新待办',
    completed: false,
    dueDate: partialTodo.dueDate,
    priority: partialTodo.priority || TaskPriority.MEDIUM,
    createdAt: new Date().toISOString(),
    category: partialTodo.category
  };
};

/**
 * 预定义的任务标签列表
 */
export const DEFAULT_TAGS: TaskTag[] = [
  { id: 'tag1', name: '剧本', color: 'bg-blue-500' },
  { id: 'tag2', name: '拍摄', color: 'bg-violet-500' },
  { id: 'tag3', name: '后期', color: 'bg-emerald-500' },
  { id: 'tag4', name: '美术', color: 'bg-amber-500' },
  { id: 'tag5', name: '音乐', color: 'bg-rose-500' }
];

/**
 * 星期几的中文标签
 */
export const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

/**
 * 月份的中文标签
 */
export const MONTH_LABELS = [
  '一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月'
];
