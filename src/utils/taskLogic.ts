
import { Task, TaskStatus, TaskPriority, ScheduleEvent, TodoItem, Reminder } from '@/types';

// 存储键名常量
const STORAGE_KEYS = {
  TASKS: 'task_management_tasks',
  SCHEDULES: 'task_management_schedules',
  TODOS: 'task_management_todos',
  REMINDERS: 'task_management_reminders',
};

// 计数器，用于确保同一毫秒内生成的ID不重复
let idCounter = 0;

// 生成唯一ID - 使用时间戳 + 自增计数器 + 随机数，确保唯一性
export const generateId = (): string => {
  const timestamp = Date.now().toString(36);
  const counter = (idCounter++).toString(36).padStart(4, '0');
  const random = Math.random().toString(36).substring(2, 6);
  return `${timestamp}-${counter}-${random}`;
};

// 获取当前日期字符串
export const getCurrentDate = (): string => {
  return new Date().toISOString().split('T')[0];
};

// 格式化日期显示
export const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return '今天';
  if (diffDays === 1) return '明天';
  if (diffDays === -1) return '昨天';
  if (diffDays > 1 && diffDays <= 7) return `${diffDays}天后`;
  if (diffDays < -1 && diffDays >= -7) return `${Math.abs(diffDays)}天前`;

  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

// 格式化时间显示
export const formatTime = (dateTimeStr: string): string => {
  const date = new Date(dateTimeStr);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

// ==================== 任务管理逻辑 ====================

// 获取所有任务
export const getTasks = (): Task[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.TASKS);
  if (stored) {
    return JSON.parse(stored);
  }
  // 返回示例数据
  const defaultTasks: Task[] = [
    {
      id: generateId(),
      title: '编写第一集剧本',
      description: '完成第一集的完整剧本，包括对话和场景描述',
      priority: 'urgent',
      status: 'in-progress',
      projectTitle: '双面人生',
      assignee: '张编剧',
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString().split('T')[0],
      createdAt: getCurrentDate(),
      tags: ['剧本', '紧急'],
    },
    {
      id: generateId(),
      title: '联系拍摄场地',
      description: '确认室内拍摄场地的可用性和价格',
      priority: 'high',
      status: 'todo',
      projectTitle: '双面人生',
      assignee: '李制片',
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 5).toISOString().split('T')[0],
      createdAt: getCurrentDate(),
      tags: ['场地', '制片'],
    },
    {
      id: generateId(),
      title: '演员试镜安排',
      description: '组织主要角色的试镜面试',
      priority: 'medium',
      status: 'todo',
      projectTitle: '双面人生',
      assignee: '王导演',
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().split('T')[0],
      createdAt: getCurrentDate(),
      tags: ['演员', '选角'],
    },
    {
      id: generateId(),
      title: '后期剪辑准备',
      description: '整理拍摄素材，准备后期剪辑',
      priority: 'low',
      status: 'review',
      projectTitle: '双面人生',
      assignee: '陈后期',
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 10).toISOString().split('T')[0],
      createdAt: getCurrentDate(),
      tags: ['后期'],
    },
    {
      id: generateId(),
      title: '配乐选择',
      description: '为剧集选择合适的背景音乐',
      priority: 'medium',
      status: 'done',
      projectTitle: '双面人生',
      assignee: '刘音乐',
      dueDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString().split('T')[0],
      createdAt: getCurrentDate(),
      completedAt: getCurrentDate(),
      tags: ['音乐', '后期'],
    },
  ];
  localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(defaultTasks));
  return defaultTasks;
};

// 保存任务
export const saveTasks = (tasks: Task[]): void => {
  localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
};

// 创建新任务
export const createTask = (taskData: Omit<Task, 'id' | 'createdAt'>): Task => {
  const newTask: Task = {
    ...taskData,
    id: generateId(),
    createdAt: getCurrentDate(),
  };
  const tasks = getTasks();
  tasks.unshift(newTask);
  saveTasks(tasks);
  return newTask;
};

// 更新任务
export const updateTask = (taskId: string, updates: Partial<Task>): Task | null => {
  const tasks = getTasks();
  const index = tasks.findIndex(t => t.id === taskId);
  if (index !== -1) {
    tasks[index] = { ...tasks[index], ...updates };
    saveTasks(tasks);
    return tasks[index];
  }
  return null;
};

// 删除任务
export const deleteTask = (taskId: string): boolean => {
  const tasks = getTasks();
  const filtered = tasks.filter(t => t.id !== taskId);
  if (filtered.length !== tasks.length) {
    saveTasks(filtered);
    return true;
  }
  return false;
};

// 移动任务到不同状态
export const moveTask = (taskId: string, newStatus: TaskStatus): Task | null => {
  const tasks = getTasks();
  const index = tasks.findIndex(t => t.id === taskId);
  if (index !== -1) {
    tasks[index].status = newStatus;
    if (newStatus === 'done') {
      tasks[index].completedAt = getCurrentDate();
    }
    saveTasks(tasks);
    return tasks[index];
  }
  return null;
};

// 按状态分组任务
export const getTasksByStatus = (status: TaskStatus): Task[] => {
  return getTasks().filter(t => t.status === status);
};

// 检查任务是否即将到期
export const isTaskDueSoon = (task: Task, days: number = 3): boolean => {
  if (!task.dueDate) return false;
  const dueDate = new Date(task.dueDate);
  const now = new Date();
  const diffDays = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
};

// 检查任务是否已过期
export const isTaskOverdue = (task: Task): boolean => {
  if (!task.dueDate || task.status === 'done') return false;
  const dueDate = new Date(task.dueDate);
  const now = new Date();
  return dueDate < now;
};

// 获取优先级颜色
export const getPriorityColor = (priority: TaskPriority): string => {
  const colors: Record<TaskPriority, string> = {
    low: 'bg-slate-100 text-slate-600',
    medium: 'bg-blue-100 text-blue-600',
    high: 'bg-orange-100 text-orange-600',
    urgent: 'bg-rose-100 text-rose-600',
  };
  return colors[priority];
};

// 获取优先级标签
export const getPriorityLabel = (priority: TaskPriority): string => {
  const labels: Record<TaskPriority, string> = {
    low: '低',
    medium: '中',
    high: '高',
    urgent: '紧急',
  };
  return labels[priority];
};

// 获取状态标签
export const getStatusLabel = (status: TaskStatus): string => {
  const labels: Record<TaskStatus, string> = {
    'todo': '待办',
    'in-progress': '进行中',
    'review': '待审核',
    'done': '已完成',
  };
  return labels[status];
};

// ==================== 日程管理逻辑 ====================

// 获取所有日程
export const getSchedules = (): ScheduleEvent[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.SCHEDULES);
  if (stored) {
    return JSON.parse(stored);
  }
  // 返回示例数据
  const now = new Date();
  const defaultSchedules: ScheduleEvent[] = [
    {
      id: generateId(),
      title: '上午拍摄 - 第一场',
      description: '拍摄男主角的独白场景',
      startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0).toISOString(),
      endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0).toISOString(),
      projectTitle: '双面人生',
      type: 'shooting',
      reminder: 60,
    },
    {
      id: generateId(),
      title: '剧本讨论会',
      description: '讨论第二集的剧情走向',
      startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 0).toISOString(),
      endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 16, 0).toISOString(),
      projectTitle: '双面人生',
      type: 'meeting',
      reminder: 30,
    },
    {
      id: generateId(),
      title: '演员试镜',
      description: '女主角候选人面试',
      startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0).toISOString(),
      endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0).toISOString(),
      projectTitle: '双面人生',
      type: 'meeting',
      reminder: 120,
    },
    {
      id: generateId(),
      title: '拍摄截止日期',
      description: '第一集拍摄必须完成',
      startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 18, 0).toISOString(),
      endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 18, 0).toISOString(),
      projectTitle: '双面人生',
      type: 'deadline',
      reminder: 1440,
    },
  ];
  localStorage.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(defaultSchedules));
  return defaultSchedules;
};

// 保存日程
export const saveSchedules = (schedules: ScheduleEvent[]): void => {
  localStorage.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(schedules));
};

// 创建新日程
export const createSchedule = (scheduleData: Omit<ScheduleEvent, 'id'>): ScheduleEvent => {
  const newSchedule: ScheduleEvent = {
    ...scheduleData,
    id: generateId(),
  };
  const schedules = getSchedules();
  schedules.push(newSchedule);
  saveSchedules(schedules);
  return newSchedule;
};

// 更新日程
export const updateSchedule = (scheduleId: string, updates: Partial<ScheduleEvent>): ScheduleEvent | null => {
  const schedules = getSchedules();
  const index = schedules.findIndex(s => s.id === scheduleId);
  if (index !== -1) {
    schedules[index] = { ...schedules[index], ...updates };
    saveSchedules(schedules);
    return schedules[index];
  }
  return null;
};

// 删除日程
export const deleteSchedule = (scheduleId: string): boolean => {
  const schedules = getSchedules();
  const filtered = schedules.filter(s => s.id !== scheduleId);
  if (filtered.length !== schedules.length) {
    saveSchedules(filtered);
    return true;
  }
  return false;
};

// 获取指定日期的日程
export const getSchedulesByDate = (date: string): ScheduleEvent[] => {
  return getSchedules().filter(s => s.startTime.startsWith(date));
};

// 获取本周的日程
export const getWeeklySchedules = (): ScheduleEvent[] => {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  return getSchedules().filter(s => {
    const scheduleDate = new Date(s.startTime);
    return scheduleDate >= weekStart && scheduleDate < weekEnd;
  });
};

// 获取日程类型颜色
export const getScheduleTypeColor = (type: ScheduleEvent['type']): string => {
  const colors: Record<ScheduleEvent['type'], string> = {
    shooting: 'bg-indigo-500',
    meeting: 'bg-emerald-500',
    deadline: 'bg-rose-500',
    other: 'bg-slate-500',
  };
  return colors[type];
};

// 获取日程类型标签
export const getScheduleTypeLabel = (type: ScheduleEvent['type']): string => {
  const labels: Record<ScheduleEvent['type'], string> = {
    shooting: '拍摄',
    meeting: '会议',
    deadline: '截止',
    other: '其他',
  };
  return labels[type];
};

// 获取当月所有日期
export const getMonthDays = (year: number, month: number): (number | null)[] => {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDay = firstDay.getDay();

  const days: (number | null)[] = [];
  for (let i = 0; i < startingDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }
  return days;
};

// ==================== 待办清单逻辑 ====================

// 获取所有待办
export const getTodos = (): TodoItem[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.TODOS);
  if (stored) {
    return JSON.parse(stored);
  }
  // 返回示例数据
  const defaultTodos: TodoItem[] = [
    {
      id: generateId(),
      title: '查看今天的拍摄安排',
      completed: false,
      createdAt: getCurrentDate(),
      category: '工作',
    },
    {
      id: generateId(),
      title: '回复演员的邮件',
      completed: true,
      createdAt: getCurrentDate(),
      completedAt: getCurrentDate(),
      category: '沟通',
    },
    {
      id: generateId(),
      title: '准备下周的道具清单',
      completed: false,
      createdAt: getCurrentDate(),
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString().split('T')[0],
      category: '准备',
    },
    {
      id: generateId(),
      title: '确认场地预约',
      completed: false,
      createdAt: getCurrentDate(),
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 1).toISOString().split('T')[0],
      category: '工作',
    },
    {
      id: generateId(),
      title: '购买咖啡和零食',
      completed: true,
      createdAt: getCurrentDate(),
      completedAt: getCurrentDate(),
      category: '生活',
    },
  ];
  localStorage.setItem(STORAGE_KEYS.TODOS, JSON.stringify(defaultTodos));
  return defaultTodos;
};

// 保存待办
export const saveTodos = (todos: TodoItem[]): void => {
  localStorage.setItem(STORAGE_KEYS.TODOS, JSON.stringify(todos));
};

// 创建新待办
export const createTodo = (title: string, category?: string, dueDate?: string): TodoItem => {
  const newTodo: TodoItem = {
    id: generateId(),
    title,
    completed: false,
    createdAt: getCurrentDate(),
    category,
    dueDate,
  };
  const todos = getTodos();
  todos.unshift(newTodo);
  saveTodos(todos);
  return newTodo;
};

// 更新待办
export const updateTodo = (todoId: string, updates: Partial<TodoItem>): TodoItem | null => {
  const todos = getTodos();
  const index = todos.findIndex(t => t.id === todoId);
  if (index !== -1) {
    todos[index] = { ...todos[index], ...updates };
    saveTodos(todos);
    return todos[index];
  }
  return null;
};

// 切换待办完成状态
export const toggleTodo = (todoId: string): TodoItem | null => {
  const todos = getTodos();
  const index = todos.findIndex(t => t.id === todoId);
  if (index !== -1) {
    todos[index].completed = !todos[index].completed;
    if (todos[index].completed) {
      todos[index].completedAt = getCurrentDate();
    } else {
      todos[index].completedAt = undefined;
    }
    saveTodos(todos);
    return todos[index];
  }
  return null;
};

// 删除待办
export const deleteTodo = (todoId: string): boolean => {
  const todos = getTodos();
  const filtered = todos.filter(t => t.id !== todoId);
  if (filtered.length !== todos.length) {
    saveTodos(filtered);
    return true;
  }
  return false;
};

// 获取未完成待办数量
export const getUncompletedTodoCount = (): number => {
  return getTodos().filter(t => !t.completed).length;
};

// 按分类获取待办
export const getTodosByCategory = (category: string): TodoItem[] => {
  return getTodos().filter(t => t.category === category);
};

// 获取所有分类
export const getTodoCategories = (): string[] => {
  const todos = getTodos();
  const categories = new Set(todos.filter(t => t.category).map(t => t.category as string));
  return Array.from(categories);
};

// ==================== 提醒系统逻辑 ====================

// 获取所有提醒
export const getReminders = (): Reminder[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.REMINDERS);
  if (stored) {
    return JSON.parse(stored);
  }
  return [];
};

// 保存提醒
export const saveReminders = (reminders: Reminder[]): void => {
  localStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(reminders));
};

// 创建新提醒
export const createReminder = (reminderData: Omit<Reminder, 'id'>): Reminder => {
  const newReminder: Reminder = {
    ...reminderData,
    id: generateId(),
  };
  const reminders = getReminders();
  reminders.unshift(newReminder);
  saveReminders(reminders);
  return newReminder;
};

// 标记提醒为已读
export const markReminderAsRead = (reminderId: string): Reminder | null => {
  const reminders = getReminders();
  const index = reminders.findIndex(r => r.id === reminderId);
  if (index !== -1) {
    reminders[index].isRead = true;
    saveReminders(reminders);
    return reminders[index];
  }
  return null;
};

// 标记所有提醒为已读
export const markAllRemindersAsRead = (): void => {
  const reminders = getReminders();
  reminders.forEach(r => r.isRead = true);
  saveReminders(reminders);
};

// 删除提醒
export const deleteReminder = (reminderId: string): boolean => {
  const reminders = getReminders();
  const filtered = reminders.filter(r => r.id !== reminderId);
  if (filtered.length !== reminders.length) {
    saveReminders(filtered);
    return true;
  }
  return false;
};

// 获取未读提醒数量
export const getUnreadReminderCount = (): number => {
  return getReminders().filter(r => !r.isRead).length;
};

// 检查并生成到期提醒
export const checkAndGenerateReminders = (): Reminder[] => {
  const newReminders: Reminder[] = [];
  const tasks = getTasks();
  const schedules = getSchedules();
  const todos = getTodos();
  const now = new Date();

  // 检查任务截止日期
  tasks.forEach(task => {
    if (task.dueDate && task.status !== 'done') {
      const dueDate = new Date(task.dueDate);
      const diffHours = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);

      if (diffHours > 0 && diffHours <= 24) {
        const existingReminder = getReminders().find(
          r => r.relatedId === task.id && r.type === 'task' && !r.isRead
        );
        if (!existingReminder) {
          newReminders.push(
            createReminder({
              title: `任务即将到期：${task.title}`,
              message: `该任务将于 ${formatDate(task.dueDate)} 到期，请及时完成！`,
              dueDate: task.dueDate,
              isUrgent: diffHours <= 6 || task.priority === 'urgent',
              isRead: false,
              type: 'task',
              relatedId: task.id,
            })
          );
        }
      }

      if (diffHours < 0) {
        const existingReminder = getReminders().find(
          r => r.relatedId === task.id && r.type === 'task' && !r.isRead
        );
        if (!existingReminder) {
          newReminders.push(
            createReminder({
              title: `任务已过期：${task.title}`,
              message: `该任务已于 ${formatDate(task.dueDate)} 到期，请尽快处理！`,
              dueDate: task.dueDate,
              isUrgent: true,
              isRead: false,
              type: 'task',
              relatedId: task.id,
            })
          );
        }
      }
    }
  });

  // 检查日程
  schedules.forEach(schedule => {
    const startTime = new Date(schedule.startTime);
    const diffHours = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours > 0 && diffHours <= 2) {
      const existingReminder = getReminders().find(
        r => r.relatedId === schedule.id && r.type === 'schedule' && !r.isRead
      );
      if (!existingReminder) {
        newReminders.push(
          createReminder({
            title: `日程提醒：${schedule.title}`,
            message: `${getScheduleTypeLabel(schedule.type)}将在 ${Math.round(diffHours * 60)} 分钟后开始`,
            dueDate: schedule.startTime,
            isUrgent: diffHours <= 1,
            isRead: false,
            type: 'schedule',
            relatedId: schedule.id,
          })
        );
      }
    }
  });

  // 检查待办
  todos.forEach(todo => {
    if (todo.dueDate && !todo.completed) {
      const dueDate = new Date(todo.dueDate);
      const diffDays = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);

      if (diffDays > 0 && diffDays <= 1) {
        const existingReminder = getReminders().find(
          r => r.relatedId === todo.id && r.type === 'todo' && !r.isRead
        );
        if (!existingReminder) {
          newReminders.push(
            createReminder({
              title: `待办即将到期：${todo.title}`,
              message: `该待办事项将于 ${formatDate(todo.dueDate)} 到期`,
              dueDate: todo.dueDate,
              isUrgent: diffDays <= 0.5,
              isRead: false,
              type: 'todo',
              relatedId: todo.id,
            })
          );
        }
      }
    }
  });

  return newReminders;
};

// ==================== 统计信息 ====================

// 获取任务统计
export const getTaskStats = () => {
  const tasks = getTasks();
  return {
    total: tasks.length,
    todo: tasks.filter(t => t.status === 'todo').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    review: tasks.filter(t => t.status === 'review').length,
    done: tasks.filter(t => t.status === 'done').length,
    overdue: tasks.filter(isTaskOverdue).length,
    dueSoon: tasks.filter(t => isTaskDueSoon(t, 3)).length,
  };
};
