/**
 * taskScheduleSlice - 任务日程 Redux 状态切片
 *
 * 管理看板任务、日程事件、待办清单、截止提醒四部分状态。
 * 所有用户输入在存入 store 前经过 sanitizePlainText 过滤，防止 XSS。
 */
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { KanbanTask, KanbanColumnStatus, ScheduleEvent, TodoItem, DeadlineReminder, TaskPriority } from '@/types';

/** 任务日程模块的全局状态结构 */
interface TaskScheduleState {
  kanbanTasks: KanbanTask[];
  scheduleEvents: ScheduleEvent[];
  todoItems: TodoItem[];
  deadlineReminders: DeadlineReminder[];
}

/** 生成唯一 ID，基于时间戳和随机字符串 */
const generateId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

/**
 * sanitizePlainText - 对用户输入的纯文本进行 XSS 过滤
 * 移除所有 HTML 标签和危险字符，仅保留安全文本
 */
const sanitizePlainText = (input: string): string => {
  return input
    .replace(/</g, '')
    .replace(/>/g, '')
    .replace(/"/g, '')
    .replace(/'/g, '')
    .replace(/&/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
};

/**
 * sanitizeTags - 过滤标签数组，逐项清理后去重去空
 */
const sanitizeTags = (tags: string[]): string[] => {
  const cleaned = tags.map(t => sanitizePlainText(t)).filter(Boolean);
  return [...new Set(cleaned)];
};

/** 辅助日期常量，用于生成示例数据 */
const now = new Date();
const todayStr = now.toISOString().split('T')[0];
const tomorrowStr = new Date(now.getTime() + 86400000).toISOString().split('T')[0];
const dayAfterStr = new Date(now.getTime() + 2 * 86400000).toISOString().split('T')[0];
const nextWeekStr = new Date(now.getTime() + 7 * 86400000).toISOString().split('T')[0];

/** 初始状态，包含短剧拍摄相关的示例数据 */
const initialState: TaskScheduleState = {
  kanbanTasks: [
    { id: generateId(), title: '确定第一集剧本终稿', description: '完成第一集的剧本终审并定稿', columnStatus: 'todo', priority: 'high', assignee: '喵酱', dueDate: tomorrowStr, tags: ['剧本'], createdAt: todayStr, order: 0 },
    { id: generateId(), title: '选角会议', description: '与导演团队确认主角及配角人选', columnStatus: 'todo', priority: 'urgent', assignee: '导演组', dueDate: dayAfterStr, tags: ['选角'], createdAt: todayStr, order: 1 },
    { id: generateId(), title: '场地勘察', description: '前往拍摄场地进行实地勘察', columnStatus: 'inProgress', priority: 'medium', assignee: '制片组', dueDate: nextWeekStr, tags: ['场地'], createdAt: todayStr, order: 0 },
    { id: generateId(), title: '服装道具清单', description: '整理各角色服装和道具需求清单', columnStatus: 'inProgress', priority: 'medium', assignee: '美术组', dueDate: nextWeekStr, tags: ['道具'], createdAt: todayStr, order: 1 },
    { id: generateId(), title: '项目立项审批', description: '完成项目立项审批流程', columnStatus: 'done', priority: 'high', assignee: '制片人', dueDate: todayStr, tags: ['审批'], createdAt: todayStr, order: 0 },
    { id: generateId(), title: '拍摄预算编制', description: '完成拍摄预算的编制和审批', columnStatus: 'done', priority: 'high', assignee: '制片组', dueDate: todayStr, tags: ['预算'], createdAt: todayStr, order: 1 },
  ],
  scheduleEvents: [
    { id: generateId(), title: '第一集拍摄', date: tomorrowStr, startTime: '08:00', endTime: '18:00', type: 'shooting', location: '横店影视城', description: '第一集全场景拍摄', color: '#6366f1' },
    { id: generateId(), title: '剧本评审会', date: dayAfterStr, startTime: '14:00', endTime: '16:00', type: 'review', location: '会议室A', description: '评审第二集剧本初稿', color: '#f59e0b' },
    { id: generateId(), title: '演员试镜', date: dayAfterStr, startTime: '09:00', endTime: '12:00', type: 'meeting', location: '排练厅', description: '配角试镜及确认', color: '#10b981' },
    { id: generateId(), title: '第二集拍摄', date: nextWeekStr, startTime: '08:00', endTime: '18:00', type: 'shooting', location: '横店影视城', description: '第二集全场景拍摄', color: '#6366f1' },
  ],
  todoItems: [
    { id: generateId(), title: '联系摄影师确认档期', completed: false, priority: 'high', dueDate: tomorrowStr, createdAt: todayStr, category: '拍摄' },
    { id: generateId(), title: '整理第二集剧本大纲', completed: false, priority: 'medium', dueDate: dayAfterStr, createdAt: todayStr, category: '剧本' },
    { id: generateId(), title: '确认服装供应商报价', completed: false, priority: 'low', dueDate: nextWeekStr, createdAt: todayStr, category: '采购' },
    { id: generateId(), title: '提交拍摄许可证申请', completed: true, priority: 'urgent', dueDate: todayStr, createdAt: todayStr, category: '行政' },
    { id: generateId(), title: '预约灯光设备', completed: true, priority: 'high', dueDate: todayStr, createdAt: todayStr, category: '设备' },
  ],
  deadlineReminders: [],
};

const taskScheduleSlice = createSlice({
  name: 'taskSchedule',
  initialState,
  reducers: {
    /** 新增看板任务，自动生成 id/createdAt/order，对用户输入进行 XSS 过滤 */
    addKanbanTask(state, action: PayloadAction<Omit<KanbanTask, 'id' | 'createdAt' | 'order'>>) {
      const tasksInColumn = state.kanbanTasks.filter(t => t.columnStatus === action.payload.columnStatus);
      state.kanbanTasks.push({
        ...action.payload,
        title: sanitizePlainText(action.payload.title),
        description: sanitizePlainText(action.payload.description),
        assignee: sanitizePlainText(action.payload.assignee),
        tags: sanitizeTags(action.payload.tags),
        id: generateId(),
        createdAt: new Date().toISOString().split('T')[0],
        order: tasksInColumn.length,
      });
    },

    /** 更新看板任务的指定字段，对文本字段进行 XSS 过滤 */
    updateKanbanTask(state, action: PayloadAction<{ id: string; updates: Partial<KanbanTask> }>) {
      const idx = state.kanbanTasks.findIndex(t => t.id === action.payload.id);
      if (idx !== -1) {
        const updates = { ...action.payload.updates };
        if (updates.title) updates.title = sanitizePlainText(updates.title);
        if (updates.description) updates.description = sanitizePlainText(updates.description);
        if (updates.assignee) updates.assignee = sanitizePlainText(updates.assignee);
        if (updates.tags) updates.tags = sanitizeTags(updates.tags);
        state.kanbanTasks[idx] = { ...state.kanbanTasks[idx], ...updates };
      }
    },

    /** 移动看板任务到目标列及目标位置，并重排列序 */
    moveKanbanTask(state, action: PayloadAction<{ taskId: string; targetColumn: KanbanColumnStatus; targetOrder: number }>) {
      const task = state.kanbanTasks.find(t => t.id === action.payload.taskId);
      if (!task) return;
      const oldColumn = task.columnStatus;
      const newColumn = action.payload.targetColumn;
      task.columnStatus = newColumn;
      task.order = action.payload.targetOrder;
      state.kanbanTasks
        .filter(t => t.columnStatus === oldColumn && t.id !== task.id)
        .sort((a, b) => a.order - b.order)
        .forEach((t, i) => { t.order = i; });
      state.kanbanTasks
        .filter(t => t.columnStatus === newColumn && t.id !== task.id && t.order >= action.payload.targetOrder)
        .forEach(t => { t.order += 1; });
    },

    /** 删除指定 ID 的看板任务 */
    deleteKanbanTask(state, action: PayloadAction<string>) {
      state.kanbanTasks = state.kanbanTasks.filter(t => t.id !== action.payload);
    },

    /** 新增日程事件，对用户输入进行 XSS 过滤 */
    addScheduleEvent(state, action: PayloadAction<Omit<ScheduleEvent, 'id'>>) {
      state.scheduleEvents.push({
        ...action.payload,
        title: sanitizePlainText(action.payload.title),
        location: sanitizePlainText(action.payload.location),
        description: sanitizePlainText(action.payload.description),
        id: generateId(),
      });
    },

    /** 更新日程事件的指定字段，对文本字段进行 XSS 过滤 */
    updateScheduleEvent(state, action: PayloadAction<{ id: string; updates: Partial<ScheduleEvent> }>) {
      const idx = state.scheduleEvents.findIndex(e => e.id === action.payload.id);
      if (idx !== -1) {
        const updates = { ...action.payload.updates };
        if (updates.title) updates.title = sanitizePlainText(updates.title);
        if (updates.location) updates.location = sanitizePlainText(updates.location);
        if (updates.description) updates.description = sanitizePlainText(updates.description);
        state.scheduleEvents[idx] = { ...state.scheduleEvents[idx], ...updates };
      }
    },

    /** 删除指定 ID 的日程事件 */
    deleteScheduleEvent(state, action: PayloadAction<string>) {
      state.scheduleEvents = state.scheduleEvents.filter(e => e.id !== action.payload);
    },

    /** 新增待办事项，对用户输入进行 XSS 过滤 */
    addTodoItem(state, action: PayloadAction<Omit<TodoItem, 'id' | 'createdAt' | 'completed'>>) {
      state.todoItems.push({
        ...action.payload,
        title: sanitizePlainText(action.payload.title),
        category: sanitizePlainText(action.payload.category),
        id: generateId(),
        completed: false,
        createdAt: new Date().toISOString().split('T')[0],
      });
    },

    /** 切换待办事项的完成状态 */
    toggleTodoItem(state, action: PayloadAction<string>) {
      const item = state.todoItems.find(t => t.id === action.payload);
      if (item) {
        item.completed = !item.completed;
      }
    },

    /** 更新待办事项的指定字段，对文本字段进行 XSS 过滤 */
    updateTodoItem(state, action: PayloadAction<{ id: string; updates: Partial<TodoItem> }>) {
      const idx = state.todoItems.findIndex(t => t.id === action.payload.id);
      if (idx !== -1) {
        const updates = { ...action.payload.updates };
        if (updates.title) updates.title = sanitizePlainText(updates.title);
        if (updates.category) updates.category = sanitizePlainText(updates.category);
        state.todoItems[idx] = { ...state.todoItems[idx], ...updates };
      }
    },

    /** 删除指定 ID 的待办事项 */
    deleteTodoItem(state, action: PayloadAction<string>) {
      state.todoItems = state.todoItems.filter(t => t.id !== action.payload);
    },

    /** 新增截止提醒 */
    addDeadlineReminder(state, action: PayloadAction<Omit<DeadlineReminder, 'id' | 'isRead'>>) {
      state.deadlineReminders.push({
        ...action.payload,
        title: sanitizePlainText(action.payload.title),
        id: generateId(),
        isRead: false,
      });
    },

    /** 标记指定提醒为已读 */
    markReminderRead(state, action: PayloadAction<string>) {
      const reminder = state.deadlineReminders.find(r => r.id === action.payload);
      if (reminder) {
        reminder.isRead = true;
      }
    },

    /** 清除所有已读提醒 */
    clearReadReminders(state) {
      state.deadlineReminders = state.deadlineReminders.filter(r => !r.isRead);
    },

    /**
     * 自动生成截止提醒
     * 扫描所有 3 天内到期的未完成任务和未完成待办，
     * 对尚未生成过提醒的项目创建新的 DeadlineReminder。
     * 标题文本经 sanitize 过滤以防止 XSS。
     */
    generateDeadlineReminders(state) {
      const now = new Date();
      const threeDaysLater = new Date(now.getTime() + 3 * 86400000);
      const existingKeys = new Set(state.deadlineReminders.map(r => `${r.taskId || ''}-${r.todoId || ''}`));
      state.kanbanTasks.forEach(task => {
        const due = new Date(task.dueDate);
        if (due <= threeDaysLater && task.columnStatus !== 'done') {
          const key = `task-${task.id}`;
          if (!existingKeys.has(key)) {
            state.deadlineReminders.push({
              id: generateId(),
              taskId: task.id,
              title: sanitizePlainText(`任务即将到期: ${task.title}`),
              dueDate: task.dueDate,
              isRead: false,
              remindAt: now.toISOString(),
            });
            existingKeys.add(key);
          }
        }
      });
      state.todoItems.forEach(todo => {
        if (todo.completed) return;
        const due = new Date(todo.dueDate);
        if (due <= threeDaysLater) {
          const key = `todo-${todo.id}`;
          if (!existingKeys.has(key)) {
            state.deadlineReminders.push({
              id: generateId(),
              todoId: todo.id,
              title: sanitizePlainText(`待办即将到期: ${todo.title}`),
              dueDate: todo.dueDate,
              isRead: false,
              remindAt: now.toISOString(),
            });
            existingKeys.add(key);
          }
        }
      });
    },
  },
});

export const {
  addKanbanTask,
  updateKanbanTask,
  moveKanbanTask,
  deleteKanbanTask,
  addScheduleEvent,
  updateScheduleEvent,
  deleteScheduleEvent,
  addTodoItem,
  toggleTodoItem,
  updateTodoItem,
  deleteTodoItem,
  addDeadlineReminder,
  markReminderRead,
  clearReadReminders,
  generateDeadlineReminders,
} = taskScheduleSlice.actions;

export default taskScheduleSlice.reducer;
