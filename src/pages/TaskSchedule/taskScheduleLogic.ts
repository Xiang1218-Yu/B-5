/**
 * taskScheduleLogic - 任务日程模块逻辑层
 *
 * 封装所有 Redux 状态读写操作，提供类型安全的 handler 给 UI 层调用。
 * 负责：定时器管理、Notification 生命周期、提醒去重、输入过滤。
 */
import { useDispatch, useSelector } from 'react-redux';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { RootState, AppDispatch } from '@/store';
import {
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
} from '@/store/slices/taskScheduleSlice';
import {
  KanbanTask,
  KanbanColumnStatus,
  ScheduleEvent,
  TodoItem,
  DeadlineReminder,
  TaskPriority,
} from '@/types';

/** Tab 页签类型 */
export type TabKey = 'kanban' | 'schedule' | 'todo';

/** 看板列配置：key 对应 KanbanColumnStatus，label 为显示文本，color 为圆点色 */
export const KANBAN_COLUMNS: { key: KanbanColumnStatus; label: string; color: string }[] = [
  { key: 'todo', label: '待办', color: 'bg-slate-500' },
  { key: 'inProgress', label: '进行中', color: 'bg-amber-500' },
  { key: 'done', label: '已完成', color: 'bg-emerald-500' },
];

/** 优先级样式映射表 */
export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string }> = {
  low: { label: '低', color: 'text-slate-500', bg: 'bg-slate-100' },
  medium: { label: '中', color: 'text-blue-600', bg: 'bg-blue-50' },
  high: { label: '高', color: 'text-amber-600', bg: 'bg-amber-50' },
  urgent: { label: '紧急', color: 'text-rose-600', bg: 'bg-rose-50' },
};

/** 日程事件类型样式映射表 */
export const EVENT_TYPE_CONFIG: Record<ScheduleEvent['type'], { label: string; color: string }> = {
  shooting: { label: '拍摄', color: '#6366f1' },
  meeting: { label: '会议', color: '#10b981' },
  review: { label: '评审', color: '#f59e0b' },
  other: { label: '其他', color: '#8b5cf6' },
};

/** 待办分类列表 */
export const TODO_CATEGORIES = ['拍摄', '剧本', '采购', '行政', '设备', '其他'];

/**
 * isValidHexColor - 校验字符串是否为合法的 CSS hex 颜色值
 * 防止通过 color 字段注入非法 style 值导致 XSS
 */
const isValidHexColor = (value: string): boolean => /^#[0-9a-fA-F]{3,8}$/.test(value);

/**
 * sanitizeForNotification - 过滤通知标题/正文中的危险字符
 * Notification API 的 body/title 不渲染 HTML，但仍需防止注入
 */
const sanitizeForNotification = (input: string): string => {
  return input.replace(/</g, '').replace(/>/g, '').replace(/"/g, '').trim();
};

/**
 * useTaskScheduleLogic - 任务日程核心逻辑 Hook
 *
 * 职责：
 * 1. 从 Redux 读取 taskSchedule 状态
 * 2. 提供所有 CRUD 的 dispatch handler
 * 3. 管理定时器（每 60 秒扫描截止提醒），组件卸载时清理
 * 4. 管理浏览器 Notification，组件卸载时关闭已创建通知
 * 5. 对传入 Notification 的文本做 sanitize
 */
export function useTaskScheduleLogic() {
  const dispatch = useDispatch<AppDispatch>();
  const taskSchedule = useSelector((state: RootState) => state.taskSchedule);

  /** 用于追踪已发送通知的 ref，组件卸载时关闭，防止内存泄漏 */
  const activeNotificationsRef = useRef<Notification[]>([]);

  /** 定时扫描截止提醒，组件卸载时清理 interval 防止内存泄漏 */
  useEffect(() => {
    dispatch(generateDeadlineReminders());
    const intervalId = setInterval(() => {
      dispatch(generateDeadlineReminders());
    }, 60000);

    return () => {
      clearInterval(intervalId);
    };
  }, [dispatch]);

  /** 组件卸载时关闭所有未关闭的 Notification，防止内存泄漏 */
  useEffect(() => {
    return () => {
      activeNotificationsRef.current.forEach(n => {
        try { n.close(); } catch { /* 忽略已关闭的通知 */ }
      });
      activeNotificationsRef.current = [];
    };
  }, []);

  /** 计算未读提醒数量 */
  const unreadReminders = useMemo(
    () => taskSchedule.deadlineReminders.filter(r => !r.isRead),
    [taskSchedule.deadlineReminders]
  );

  /** 按列获取看板任务并排序 */
  const getKanbanTasksByColumn = useCallback(
    (column: KanbanColumnStatus): KanbanTask[] =>
      taskSchedule.kanbanTasks
        .filter(t => t.columnStatus === column)
        .sort((a, b) => a.order - b.order),
    [taskSchedule.kanbanTasks]
  );

  /** 按日期获取日程事件并排序 */
  const getScheduleEventsByDate = useCallback(
    (date: string): ScheduleEvent[] =>
      taskSchedule.scheduleEvents
        .filter(e => e.date === date)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [taskSchedule.scheduleEvents]
  );

  /** 新增看板任务 */
  const handleAddKanbanTask = useCallback(
    (task: Omit<KanbanTask, 'id' | 'createdAt' | 'order'>) => {
      dispatch(addKanbanTask(task));
    },
    [dispatch]
  );

  /** 更新看板任务 */
  const handleUpdateKanbanTask = useCallback(
    (id: string, updates: Partial<KanbanTask>) => {
      dispatch(updateKanbanTask({ id, updates }));
    },
    [dispatch]
  );

  /** 移动看板任务到目标列 */
  const handleMoveKanbanTask = useCallback(
    (taskId: string, targetColumn: KanbanColumnStatus, targetOrder: number) => {
      dispatch(moveKanbanTask({ taskId, targetColumn, targetOrder }));
    },
    [dispatch]
  );

  /** 删除看板任务 */
  const handleDeleteKanbanTask = useCallback(
    (id: string) => {
      dispatch(deleteKanbanTask(id));
    },
    [dispatch]
  );

  /** 新增日程事件 */
  const handleAddScheduleEvent = useCallback(
    (event: Omit<ScheduleEvent, 'id'>) => {
      dispatch(addScheduleEvent(event));
    },
    [dispatch]
  );

  /** 更新日程事件 */
  const handleUpdateScheduleEvent = useCallback(
    (id: string, updates: Partial<ScheduleEvent>) => {
      dispatch(updateScheduleEvent({ id, updates }));
    },
    [dispatch]
  );

  /** 删除日程事件 */
  const handleDeleteScheduleEvent = useCallback(
    (id: string) => {
      dispatch(deleteScheduleEvent(id));
    },
    [dispatch]
  );

  /** 新增待办事项 */
  const handleAddTodoItem = useCallback(
    (item: Omit<TodoItem, 'id' | 'createdAt' | 'completed'>) => {
      dispatch(addTodoItem(item));
    },
    [dispatch]
  );

  /** 切换待办完成状态 */
  const handleToggleTodoItem = useCallback(
    (id: string) => {
      dispatch(toggleTodoItem(id));
    },
    [dispatch]
  );

  /** 更新待办事项 */
  const handleUpdateTodoItem = useCallback(
    (id: string, updates: Partial<TodoItem>) => {
      dispatch(updateTodoItem({ id, updates }));
    },
    [dispatch]
  );

  /** 删除待办事项 */
  const handleDeleteTodoItem = useCallback(
    (id: string) => {
      dispatch(deleteTodoItem(id));
    },
    [dispatch]
  );

  /** 标记提醒为已读 */
  const handleMarkReminderRead = useCallback(
    (id: string) => {
      dispatch(markReminderRead(id));
    },
    [dispatch]
  );

  /** 清除所有已读提醒 */
  const handleClearReadReminders = useCallback(() => {
    dispatch(clearReadReminders());
  }, [dispatch]);

  /** 请求浏览器通知权限 */
  const requestNotificationPermission = useCallback(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  /**
   * 当 unreadReminders 变化时，发送浏览器通知
   * - 对通知文本做 sanitize 防止注入
   * - 将创建的 Notification 存入 ref，组件卸载时关闭
   * - 避免重复通知：仅在有新的未读提醒时触发
   */
  const lastNotifiedCountRef = useRef(0);
  useEffect(() => {
    if (
      unreadReminders.length > 0 &&
      unreadReminders.length > lastNotifiedCountRef.current &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      const latest = unreadReminders[unreadReminders.length - 1];
      try {
        const notification = new Notification(
          sanitizeForNotification('任务截止提醒'),
          {
            body: sanitizeForNotification(latest.title),
            icon: '/favicon.ico',
          }
        );
        activeNotificationsRef.current.push(notification);
        notification.onclose = () => {
          activeNotificationsRef.current = activeNotificationsRef.current.filter(n => n !== notification);
        };
      } catch {
        /* 部分浏览器在沙箱环境可能抛出异常，静默忽略 */
      }
    }
    lastNotifiedCountRef.current = unreadReminders.length;
  }, [unreadReminders]);

  /** 导出 color 校验函数，供 UI 层安全使用 style 属性 */
  const getSafeEventColor = useCallback((color: string | undefined, fallback: string): string => {
    if (color && isValidHexColor(color)) return color;
    return fallback;
  }, []);

  return {
    taskSchedule,
    unreadReminders,
    getKanbanTasksByColumn,
    getScheduleEventsByDate,
    handleAddKanbanTask,
    handleUpdateKanbanTask,
    handleMoveKanbanTask,
    handleDeleteKanbanTask,
    handleAddScheduleEvent,
    handleUpdateScheduleEvent,
    handleDeleteScheduleEvent,
    handleAddTodoItem,
    handleToggleTodoItem,
    handleUpdateTodoItem,
    handleDeleteTodoItem,
    handleMarkReminderRead,
    handleClearReadReminders,
    requestNotificationPermission,
    getSafeEventColor,
  };
}
