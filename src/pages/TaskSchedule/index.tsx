/**
 * TaskSchedule - 任务日程页面 UI 层
 *
 * 包含三个 Tab 视图：任务看板（Kanban）、日程规划（Schedule）、待办清单（Todo），
 * 以及截止提醒面板、新建弹窗等子组件。
 * 所有用户输入通过 Redux slice 的 sanitize 过滤，style 注入通过 getSafeEventColor 校验。
 */
import React, { useState, useMemo } from 'react';
import {
  Plus,
  X,
  GripVertical,
  Calendar,
  Clock,
  MapPin,
  Bell,
  BellRing,
  CheckCircle2,
  Circle,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Tag,
  User,
  AlertTriangle,
} from 'lucide-react';
import {
  useTaskScheduleLogic,
  KANBAN_COLUMNS,
  PRIORITY_CONFIG,
  EVENT_TYPE_CONFIG,
  TODO_CATEGORIES,
  TabKey,
} from './taskScheduleLogic';
import {
  KanbanTask,
  KanbanColumnStatus,
  ScheduleEvent,
  TodoItem,
  TaskPriority,
} from '@/types';

/** 任务日程主组件：组合看板、日程、待办三个子视图与提醒面板 */
const TaskSchedule: React.FC = () => {
  const logic = useTaskScheduleLogic();
  const [activeTab, setActiveTab] = useState<TabKey>('kanban');
  const [showReminderPanel, setShowReminderPanel] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [showAddTodoModal, setShowAddTodoModal] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<KanbanColumnStatus | null>(null);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <ReminderPanel
        isOpen={showReminderPanel}
        reminders={logic.taskSchedule.deadlineReminders}
        unreadCount={logic.unreadReminders.length}
        onToggle={() => setShowReminderPanel(!showReminderPanel)}
        onMarkRead={logic.handleMarkReminderRead}
        onClearRead={logic.handleClearReadReminders}
        onRequestPermission={logic.requestNotificationPermission}
      />

      <TabHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        reminderCount={logic.unreadReminders.length}
        onReminderClick={() => setShowReminderPanel(!showReminderPanel)}
      />

      {activeTab === 'kanban' && (
        <KanbanBoard
          tasks={logic.taskSchedule.kanbanTasks}
          getTasksByColumn={logic.getKanbanTasksByColumn}
          onAddTask={() => setShowAddTaskModal(true)}
          onMoveTask={logic.handleMoveKanbanTask}
          onDeleteTask={logic.handleDeleteKanbanTask}
          onUpdateTask={logic.handleUpdateKanbanTask}
          draggedTaskId={draggedTaskId}
          setDraggedTaskId={setDraggedTaskId}
          dropTarget={dropTarget}
          setDropTarget={setDropTarget}
        />
      )}

      {activeTab === 'schedule' && (
        <ScheduleView
          events={logic.taskSchedule.scheduleEvents}
          onAddEvent={() => setShowAddEventModal(true)}
          onDeleteEvent={logic.handleDeleteScheduleEvent}
          getSafeEventColor={logic.getSafeEventColor}
        />
      )}

      {activeTab === 'todo' && (
        <TodoList
          items={logic.taskSchedule.todoItems}
          onAddItem={() => setShowAddTodoModal(true)}
          onToggleItem={logic.handleToggleTodoItem}
          onDeleteItem={logic.handleDeleteTodoItem}
          onUpdateItem={logic.handleUpdateTodoItem}
        />
      )}

      {showAddTaskModal && (
        <AddKanbanTaskModal
          onClose={() => setShowAddTaskModal(false)}
          onAdd={logic.handleAddKanbanTask}
        />
      )}

      {showAddEventModal && (
        <AddScheduleEventModal
          onClose={() => setShowAddEventModal(false)}
          onAdd={logic.handleAddScheduleEvent}
        />
      )}

      {showAddTodoModal && (
        <AddTodoItemModal
          onClose={() => setShowAddTodoModal(false)}
          onAdd={logic.handleAddTodoItem}
        />
      )}
    </div>
  );
};

/* ========== 提醒面板组件，展示即将到期的任务/待办提醒 ========== */
interface ReminderPanelProps {
  isOpen: boolean;
  reminders: { id: string; title: string; dueDate: string; isRead: boolean }[];
  unreadCount: number;
  onToggle: () => void;
  onMarkRead: (id: string) => void;
  onClearRead: () => void;
  onRequestPermission: () => void;
}

const ReminderPanel: React.FC<ReminderPanelProps> = ({
  isOpen,
  reminders,
  unreadCount,
  onToggle,
  onMarkRead,
  onClearRead,
  onRequestPermission,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed right-4 top-20 z-50 w-80 max-h-[70vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-right-4 duration-300">
      <div className="p-4 bg-gradient-to-r from-rose-500 to-amber-500 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BellRing className="w-5 h-5" />
          <span className="font-bold text-sm">截止提醒</span>
          {unreadCount > 0 && (
            <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px] font-black">{unreadCount}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onRequestPermission} className="text-[10px] font-bold opacity-80 hover:opacity-100">
            开启通知
          </button>
          <button onClick={onToggle} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="overflow-y-auto max-h-[55vh] custom-scrollbar">
        {reminders.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <Bell className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-medium">暂无提醒</p>
          </div>
        ) : (
          reminders.map(reminder => (
            <div
              key={reminder.id}
              className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer ${!reminder.isRead ? 'bg-amber-50/50' : ''}`}
              onClick={() => onMarkRead(reminder.id)}
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${!reminder.isRead ? 'text-amber-500' : 'text-slate-300'}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-bold truncate ${!reminder.isRead ? 'text-slate-800' : 'text-slate-500'}`}>
                    {reminder.title}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> 截止: {reminder.dueDate}
                  </p>
                </div>
                {!reminder.isRead && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 mt-2" />}
              </div>
            </div>
          ))
        )}
      </div>
      {reminders.some(r => r.isRead) && (
        <div className="p-3 border-t border-slate-100">
          <button
            onClick={onClearRead}
            className="w-full text-[10px] text-slate-400 hover:text-slate-600 font-bold transition-colors"
          >
            清除已读
          </button>
        </div>
      )}
    </div>
  );
};

/* ========== Tab 切换头部组件，控制看板/日程/待办视图切换 ========== */
interface TabHeaderProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  reminderCount: number;
  onReminderClick: () => void;
}

const TabHeader: React.FC<TabHeaderProps> = ({ activeTab, onTabChange, reminderCount, onReminderClick }) => {
  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'kanban', label: '任务看板', icon: <GripVertical className="w-4 h-4" /> },
    { key: 'schedule', label: '日程规划', icon: <Calendar className="w-4 h-4" /> },
    { key: 'todo', label: '待办清单', icon: <CheckCircle2 className="w-4 h-4" /> },
  ];

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 bg-white rounded-2xl p-1.5 shadow-sm border border-slate-100">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
              activeTab === tab.key
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>
      <button
        onClick={onReminderClick}
        className="relative p-3 bg-white rounded-xl shadow-sm border border-slate-100 hover:bg-slate-50 transition-colors"
      >
        <Bell className="w-5 h-5 text-slate-500" />
        {reminderCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-pulse">
            {reminderCount}
          </span>
        )}
      </button>
    </div>
  );
};

/* ========== 看板组件，三列拖拽式任务管理 ========== */
interface KanbanBoardProps {
  tasks: KanbanTask[];
  getTasksByColumn: (col: KanbanColumnStatus) => KanbanTask[];
  onAddTask: () => void;
  onMoveTask: (taskId: string, targetColumn: KanbanColumnStatus, targetOrder: number) => void;
  onDeleteTask: (id: string) => void;
  onUpdateTask: (id: string, updates: Partial<KanbanTask>) => void;
  draggedTaskId: string | null;
  setDraggedTaskId: (id: string | null) => void;
  dropTarget: KanbanColumnStatus | null;
  setDropTarget: (col: KanbanColumnStatus | null) => void;
}

const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks,
  getTasksByColumn,
  onAddTask,
  onMoveTask,
  onDeleteTask,
  onUpdateTask,
  draggedTaskId,
  setDraggedTaskId,
  dropTarget,
  setDropTarget,
}) => {
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, column: KanbanColumnStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget(column);
  };

  const handleDrop = (e: React.DragEvent, column: KanbanColumnStatus) => {
    e.preventDefault();
    if (draggedTaskId) {
      const columnTasks = getTasksByColumn(column);
      onMoveTask(draggedTaskId, column, columnTasks.length);
    }
    setDraggedTaskId(null);
    setDropTarget(null);
  };

  const handleDragLeave = () => {
    setDropTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-black text-slate-800">项目任务看板</h3>
        <button
          onClick={onAddTask}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100 active:scale-95"
        >
          <Plus className="w-4 h-4" /> 新建任务
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-h-[500px]">
        {KANBAN_COLUMNS.map(column => {
          const columnTasks = getTasksByColumn(column.key);
          const isOver = dropTarget === column.key;

          return (
            <div
              key={column.key}
              className={`bg-slate-50 rounded-2xl p-4 transition-all duration-200 ${
                isOver ? 'ring-2 ring-indigo-300 bg-indigo-50/30' : ''
              }`}
              onDragOver={e => handleDragOver(e, column.key)}
              onDrop={e => handleDrop(e, column.key)}
              onDragLeave={handleDragLeave}
            >
              <div className="flex items-center gap-2 mb-4">
                <span className={`w-2.5 h-2.5 rounded-full ${column.color}`} />
                <span className="font-black text-sm text-slate-700">{column.label}</span>
                <span className="ml-auto bg-white px-2 py-0.5 rounded-lg text-[10px] font-black text-slate-400 shadow-sm">
                  {columnTasks.length}
                </span>
              </div>

              <div className="space-y-3 min-h-[200px]">
                {columnTasks.map(task => (
                  <KanbanCard
                    key={task.id}
                    task={task}
                    isDragging={draggedTaskId === task.id}
                    onDragStart={e => handleDragStart(e, task.id)}
                    onDragEnd={() => { setDraggedTaskId(null); setDropTarget(null); }}
                    onDelete={() => onDeleteTask(task.id)}
                    onMoveToColumn={(col) => onMoveTask(task.id, col, getTasksByColumn(col).length)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ========== 看板卡片组件，展示单个任务的信息与操作 ========== */
interface KanbanCardProps {
  task: KanbanTask;
  isDragging: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onDelete: () => void;
  onMoveToColumn: (col: KanbanColumnStatus) => void;
}

const KanbanCard: React.FC<KanbanCardProps> = ({ task, isDragging, onDragStart, onDragEnd, onDelete, onMoveToColumn }) => {
  const [showActions, setShowActions] = useState(false);
  const priorityConf = PRIORITY_CONFIG[task.priority];
  const isOverdue = new Date(task.dueDate) < new Date() && task.columnStatus !== 'done';

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`bg-white rounded-xl p-4 shadow-sm border border-slate-100 cursor-grab active:cursor-grabbing transition-all hover:shadow-md ${
        isDragging ? 'opacity-50 scale-95' : ''
      } ${isOverdue ? 'border-rose-200 bg-rose-50/30' : ''}`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <GripVertical className="w-4 h-4 text-slate-300 shrink-0" />
          <span className={`px-2 py-0.5 rounded text-[10px] font-black ${priorityConf.bg} ${priorityConf.color}`}>
            {priorityConf.label}
          </span>
        </div>
        {showActions && (
          <div className="flex items-center gap-1">
            {task.columnStatus !== 'done' && (
              <button
                onClick={() => onMoveToColumn(task.columnStatus === 'todo' ? 'inProgress' : 'done')}
                className="p-1 hover:bg-emerald-50 rounded text-emerald-500 transition-colors"
                title="推进状态"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={onDelete}
              className="p-1 hover:bg-rose-50 rounded text-rose-400 transition-colors"
              title="删除"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <h4 className="font-bold text-sm text-slate-800 mb-1 ml-6">{task.title}</h4>
      {task.description && (
        <p className="text-[11px] text-slate-400 ml-6 line-clamp-2 mb-2">{task.description}</p>
      )}

      <div className="flex items-center gap-3 ml-6 mt-2 flex-wrap">
        <span className="flex items-center gap-1 text-[10px] text-slate-400">
          <User className="w-3 h-3" /> {task.assignee}
        </span>
        <span className={`flex items-center gap-1 text-[10px] ${isOverdue ? 'text-rose-500 font-bold' : 'text-slate-400'}`}>
          <Clock className="w-3 h-3" /> {task.dueDate}
        </span>
      </div>

      {task.tags.length > 0 && (
        <div className="flex items-center gap-1.5 ml-6 mt-2 flex-wrap">
          {task.tags.map(tag => (
            <span key={tag} className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-bold">
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/* ========== 日程规划组件，月历视图与日程详情面板 ========== */
interface ScheduleViewProps {
  events: ScheduleEvent[];
  onAddEvent: () => void;
  onDeleteEvent: (id: string) => void;
  /** 校验 color 值是否为合法 hex，防止 style 注入 XSS */
  getSafeEventColor: (color: string | undefined, fallback: string) => string;
}

const ScheduleView: React.FC<ScheduleViewProps> = ({ events, onAddEvent, onDeleteEvent, getSafeEventColor }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  }, [currentDate]);

  const dateStr = (day: number) => {
    const y = currentDate.getFullYear();
    const m = String(currentDate.getMonth() + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const selectedEvents = useMemo(
    () => events.filter(e => e.date === selectedDate).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [events, selectedDate]
  );

  const navigateMonth = (dir: number) => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + dir, 1));
  };

  const monthLabel = `${currentDate.getFullYear()}年${currentDate.getMonth() + 1}月`;
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-black text-slate-800">拍摄日程规划</h3>
        <button
          onClick={onAddEvent}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100 active:scale-95"
        >
          <Plus className="w-4 h-4" /> 新建日程
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <button onClick={() => navigateMonth(-1)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </button>
            <h4 className="font-black text-slate-800">{monthLabel}</h4>
            <button onClick={() => navigateMonth(1)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
              <ChevronRight className="w-5 h-5 text-slate-600" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {['日', '一', '二', '三', '四', '五', '六'].map(d => (
              <div key={d} className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest py-2">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, idx) => {
              if (day === null) return <div key={`empty-${idx}`} className="h-12" />;
              const ds = dateStr(day);
              const isToday = ds === todayStr;
              const isSelected = ds === selectedDate;
              const hasEvents = events.some(e => e.date === ds);

              return (
                <button
                  key={ds}
                  onClick={() => setSelectedDate(ds)}
                  className={`h-12 rounded-xl text-sm font-bold flex flex-col items-center justify-center gap-0.5 transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                      : isToday
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {day}
                  {hasEvents && (
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-indigo-400'}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-black text-sm text-slate-800">{selectedDate} 日程</h4>
            <span className="text-[10px] font-black text-slate-400">{selectedEvents.length} 项</span>
          </div>

          {selectedEvents.length === 0 ? (
            <div className="py-12 text-center">
              <Calendar className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-400 text-sm font-medium">当日暂无日程</p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedEvents.map(event => {
                const typeConf = EVENT_TYPE_CONFIG[event.type];
                return (
                  <div
                    key={event.id}
                    className="p-4 rounded-xl border border-slate-100 hover:shadow-md transition-all group"
                    style={{ borderLeftWidth: 4, borderLeftColor: getSafeEventColor(event.color, typeConf.color) }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h5 className="font-bold text-sm text-slate-800 truncate">{event.title}</h5>
                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          <span className="flex items-center gap-1 text-[10px] text-slate-400">
                            <Clock className="w-3 h-3" /> {event.startTime}-{event.endTime}
                          </span>
                          {event.location && (
                            <span className="flex items-center gap-1 text-[10px] text-slate-400">
                              <MapPin className="w-3 h-3" /> {event.location}
                            </span>
                          )}
                        </div>
                        <span
                          className="inline-block mt-2 px-2 py-0.5 rounded text-[9px] font-black text-white"
                          style={{ backgroundColor: getSafeEventColor(typeConf.color, '#8b5cf6') }}
                        >
                          {typeConf.label}
                        </span>
                      </div>
                      <button
                        onClick={() => onDeleteEvent(event.id)}
                        className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ========== 待办清单组件，带进度条、筛选、分类的个人待办管理 ========== */
interface TodoListProps {
  items: TodoItem[];
  onAddItem: () => void;
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onUpdateItem: (id: string, updates: Partial<TodoItem>) => void;
}

const TodoList: React.FC<TodoListProps> = ({ items, onAddItem, onToggleItem, onDeleteItem, onUpdateItem }) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (filter === 'active' && item.completed) return false;
      if (filter === 'completed' && !item.completed) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      return true;
    });
  }, [items, filter, categoryFilter]);

  const completedCount = items.filter(i => i.completed).length;
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-black text-slate-800">待办清单</h3>
        <button
          onClick={onAddItem}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100 active:scale-95"
        >
          <Plus className="w-4 h-4" /> 新建待办
        </button>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">完成进度</span>
              <span className="text-sm font-black text-indigo-600">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black text-slate-800">{completedCount}</span>
            <span className="text-slate-400 text-sm font-bold">/{items.length}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl">
            {(['all', 'active', 'completed'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  filter === f ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {f === 'all' ? '全部' : f === 'active' ? '未完成' : '已完成'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                categoryFilter === 'all' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-50 text-slate-400 hover:text-slate-600'
              }`}
            >
              全部
            </button>
            {TODO_CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                  categoryFilter === cat ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-50 text-slate-400 hover:text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-400 text-sm font-medium">暂无待办事项</p>
            </div>
          ) : (
            filteredItems.map(item => {
              const priorityConf = PRIORITY_CONFIG[item.priority];
              const isOverdue = !item.completed && new Date(item.dueDate) < new Date();

              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all group hover:shadow-sm ${
                    item.completed
                      ? 'bg-slate-50/50 border-slate-100'
                      : isOverdue
                      ? 'bg-rose-50/50 border-rose-100'
                      : 'bg-white border-slate-100'
                  }`}
                >
                  <button
                    onClick={() => onToggleItem(item.id)}
                    className="shrink-0 transition-transform active:scale-90"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 hover:text-indigo-400" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-bold truncate ${item.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                      {item.title}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${priorityConf.bg} ${priorityConf.color}`}>
                        {priorityConf.label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        <Tag className="w-3 h-3" /> {item.category}
                      </span>
                      <span className={`text-[10px] font-bold flex items-center gap-1 ${isOverdue ? 'text-rose-500' : 'text-slate-400'}`}>
                        <Clock className="w-3 h-3" /> {item.dueDate}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onDeleteItem(item.id)}
                    className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* ========== 新建看板任务弹窗，表单含标题/描述/优先级/状态列/负责人/截止日期/标签 ========== */
interface AddKanbanTaskModalProps {
  onClose: () => void;
  onAdd: (task: Omit<KanbanTask, 'id' | 'createdAt' | 'order'>) => void;
}

const AddKanbanTaskModal: React.FC<AddKanbanTaskModalProps> = ({ onClose, onAdd }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [assignee, setAssignee] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [columnStatus, setColumnStatus] = useState<KanbanColumnStatus>('todo');
  const [tags, setTags] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      description: description.trim(),
      columnStatus,
      priority,
      assignee: assignee.trim() || '未指派',
      dueDate: dueDate || new Date().toISOString().split('T')[0],
      tags: tags.trim() ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg mx-4 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-6 duration-300">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-black text-slate-800">新建任务</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">任务标题 *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" placeholder="输入任务标题" required />
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">描述</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all resize-none" placeholder="任务描述" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">优先级</label>
              <select value={priority} onChange={e => setPriority(e.target.value as TaskPriority)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all">
                {Object.entries(PRIORITY_CONFIG).map(([key, conf]) => (
                  <option key={key} value={key}>{conf.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">状态列</label>
              <select value={columnStatus} onChange={e => setColumnStatus(e.target.value as KanbanColumnStatus)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all">
                {KANBAN_COLUMNS.map(col => (
                  <option key={col.key} value={col.key}>{col.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">负责人</label>
              <input value={assignee} onChange={e => setAssignee(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" placeholder="负责人" />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">截止日期</label>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">标签 (逗号分隔)</label>
            <input value={tags} onChange={e => setTags(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" placeholder="如: 剧本, 拍摄" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-5 py-2.5 text-slate-500 font-bold text-sm rounded-xl hover:bg-slate-50 transition-colors">
              取消
            </button>
            <button type="submit" className="px-5 py-2.5 bg-indigo-600 text-white font-bold text-sm rounded-xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100 active:scale-95">
              创建任务
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ========== 新建日程弹窗，表单含标题/日期/类型/时间/地点/备注 ========== */
interface AddScheduleEventModalProps {
  onClose: () => void;
  onAdd: (event: Omit<ScheduleEvent, 'id'>) => void;
}

const AddScheduleEventModal: React.FC<AddScheduleEventModalProps> = ({ onClose, onAdd }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [type, setType] = useState<ScheduleEvent['type']>('shooting');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const typeConf = EVENT_TYPE_CONFIG[type];
    onAdd({
      title: title.trim(),
      date,
      startTime,
      endTime,
      type,
      location: location.trim(),
      description: description.trim(),
      color: typeConf.color,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg mx-4 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-6 duration-300">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-black text-slate-800">新建日程</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">日程标题 *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" placeholder="输入日程标题" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">日期</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">类型</label>
              <select value={type} onChange={e => setType(e.target.value as ScheduleEvent['type'])} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all">
                {Object.entries(EVENT_TYPE_CONFIG).map(([key, conf]) => (
                  <option key={key} value={key}>{conf.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">开始时间</label>
              <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">结束时间</label>
              <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">地点</label>
            <input value={location} onChange={e => setLocation(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" placeholder="拍摄地点或会议室" />
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">备注</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all resize-none" placeholder="日程备注" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-5 py-2.5 text-slate-500 font-bold text-sm rounded-xl hover:bg-slate-50 transition-colors">
              取消
            </button>
            <button type="submit" className="px-5 py-2.5 bg-indigo-600 text-white font-bold text-sm rounded-xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100 active:scale-95">
              创建日程
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ========== 新建待办弹窗，表单含内容/优先级/截止日期/分类 ========== */
interface AddTodoItemModalProps {
  onClose: () => void;
  onAdd: (item: Omit<TodoItem, 'id' | 'createdAt' | 'completed'>) => void;
}

const AddTodoItemModal: React.FC<AddTodoItemModalProps> = ({ onClose, onAdd }) => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState('其他');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      priority,
      dueDate: dueDate || new Date().toISOString().split('T')[0],
      category,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md mx-4 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-6 duration-300">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-black text-slate-800">新建待办</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">待办内容 *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" placeholder="输入待办事项" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">优先级</label>
              <select value={priority} onChange={e => setPriority(e.target.value as TaskPriority)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all">
                {Object.entries(PRIORITY_CONFIG).map(([key, conf]) => (
                  <option key={key} value={key}>{conf.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">截止日期</label>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all" />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">分类</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all">
              {TODO_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-5 py-2.5 text-slate-500 font-bold text-sm rounded-xl hover:bg-slate-50 transition-colors">
              取消
            </button>
            <button type="submit" className="px-5 py-2.5 bg-indigo-600 text-white font-bold text-sm rounded-xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100 active:scale-95">
              创建待办
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskSchedule;
