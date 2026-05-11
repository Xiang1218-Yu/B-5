import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckSquare,
  Clock,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Bell,
  Trash2,
  Edit3,
  MoreHorizontal,
  Columns,
  ListTodo,
  AlertCircle
} from 'lucide-react';
import {
  Task,
  TaskStatus,
  TaskPriority,
  ScheduleEvent,
  ScheduleEventType,
  TodoItem,
  ReminderNotification
} from '@/types';
import {
  getPriorityColor,
  getPriorityLabel,
  getStatusLabel,
  getEventTypeLabel,
  getEventTypeColor,
  groupTasksByStatus,
  isTaskDueSoon,
  isTaskOverdue,
  formatDate,
  getDaysInMonth,
  getEventsForDate,
  generateTaskReminders,
  generateEventReminders,
  calculateTodoCompletionRate,
  createNewTask,
  createNewEvent,
  createNewTodo,
  WEEKDAY_LABELS,
  MONTH_LABELS,
  DEFAULT_TAGS
} from '@/utils/taskScheduleUtils';
import {
  useGetTasksQuery,
  useGetScheduleEventsQuery,
  useGetTodoItemsQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useCreateScheduleEventMutation,
  useUpdateScheduleEventMutation,
  useDeleteScheduleEventMutation,
  useCreateTodoItemMutation,
  useUpdateTodoItemMutation,
  useDeleteTodoItemMutation
} from '@/store/slices/apiSlice';

type ViewMode = 'kanban' | 'schedule' | 'todo';

/**
 * 任务与日程管理页面组件
 * 包含看板视图、日程视图和待办清单三个功能模块
 */
const TaskSchedule: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showTodoModal, setShowTodoModal] = useState(false);
  const [showReminderPanel, setShowReminderPanel] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);

  const { data: tasks = [], isLoading: tasksLoading } = useGetTasksQuery();
  const { data: events = [], isLoading: eventsLoading } = useGetScheduleEventsQuery();
  const { data: todos = [], isLoading: todosLoading } = useGetTodoItemsQuery();

  const [createTask] = useCreateTaskMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();
  const [createEvent] = useCreateScheduleEventMutation();
  const [updateEvent] = useUpdateScheduleEventMutation();
  const [deleteEvent] = useDeleteScheduleEventMutation();
  const [createTodo] = useCreateTodoItemMutation();
  const [updateTodo] = useUpdateTodoItemMutation();
  const [deleteTodo] = useDeleteTodoItemMutation();

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: TaskPriority.MEDIUM,
    status: TaskStatus.TODO,
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    projectId: '',
    assigneeName: '',
    tags: [] as string[]
  });

  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    type: ScheduleEventType.SHOOTING,
    startDate: new Date().toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16),
    location: '',
    reminder: true,
    reminderMinutes: 30
  });

  const [todoForm, setTodoForm] = useState({
    title: '',
    priority: TaskPriority.MEDIUM,
    dueDate: '',
    category: ''
  });

  const [reminders, setReminders] = useState<ReminderNotification[]>([]);

  useEffect(() => {
    const taskReminders = generateTaskReminders(tasks);
    const eventReminders = generateEventReminders(events);
    setReminders([...taskReminders, ...eventReminders]);
  }, [tasks, events]);

  const groupedTasks = groupTasksByStatus(tasks);
  const calendarDays = getDaysInMonth(currentMonth.getFullYear(), currentMonth.getMonth());
  const completionRate = calculateTodoCompletionRate(todos);

  const handleCreateTask = () => {
    if (!taskForm.title.trim()) return;
    const selectedTags = DEFAULT_TAGS.filter(t => taskForm.tags.includes(t.id));
    const newTask = createNewTask({
      ...taskForm,
      dueDate: new Date(taskForm.dueDate).toISOString(),
      tags: selectedTags
    });
    createTask(newTask);
    setShowTaskModal(false);
    resetTaskForm();
  };

  const handleUpdateTask = () => {
    if (!editingTask || !taskForm.title.trim()) return;
    const selectedTags = DEFAULT_TAGS.filter(t => taskForm.tags.includes(t.id));
    updateTask({
      id: editingTask.id,
      changes: {
        ...taskForm,
        dueDate: new Date(taskForm.dueDate).toISOString(),
        tags: selectedTags
      }
    });
    setShowTaskModal(false);
    setEditingTask(null);
    resetTaskForm();
  };

  const handleDeleteTask = (taskId: string) => {
    deleteTask(taskId);
  };

  const resetTaskForm = () => {
    setTaskForm({
      title: '',
      description: '',
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.TODO,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      projectId: '',
      assigneeName: '',
      tags: []
    });
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate.split('T')[0],
      projectId: task.projectId,
      assigneeName: task.assigneeName || '',
      tags: task.tags.map(t => t.id)
    });
    setShowTaskModal(true);
  };

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (status: TaskStatus) => {
    if (!draggedTask) return;
    updateTask({
      id: draggedTask.id,
      changes: { status }
    });
    setDraggedTask(null);
  };

  const handleCreateEvent = () => {
    if (!eventForm.title.trim()) return;
    const newEvent = createNewEvent({
      ...eventForm,
      startDate: new Date(eventForm.startDate).toISOString(),
      endDate: new Date(eventForm.endDate).toISOString()
    });
    createEvent(newEvent);
    setShowEventModal(false);
    resetEventForm();
  };

  const handleUpdateEvent = () => {
    if (!editingEvent || !eventForm.title.trim()) return;
    updateEvent({
      id: editingEvent.id,
      changes: {
        ...eventForm,
        startDate: new Date(eventForm.startDate).toISOString(),
        endDate: new Date(eventForm.endDate).toISOString()
      }
    });
    setShowEventModal(false);
    setEditingEvent(null);
    resetEventForm();
  };

  const handleDeleteEvent = (eventId: string) => {
    deleteEvent(eventId);
  };

  const resetEventForm = () => {
    setEventForm({
      title: '',
      description: '',
      type: ScheduleEventType.SHOOTING,
      startDate: new Date().toISOString().slice(0, 16),
      endDate: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16),
      location: '',
      reminder: true,
      reminderMinutes: 30
    });
  };

  const openEditEvent = (event: ScheduleEvent) => {
    setEditingEvent(event);
    setEventForm({
      title: event.title,
      description: event.description,
      type: event.type,
      startDate: event.startDate.slice(0, 16),
      endDate: event.endDate.slice(0, 16),
      location: event.location || '',
      reminder: event.reminder || false,
      reminderMinutes: event.reminderMinutes || 30
    });
    setShowEventModal(true);
  };

  const handleCreateTodo = () => {
    if (!todoForm.title.trim()) return;
    const newTodo = createNewTodo({
      ...todoForm,
      dueDate: todoForm.dueDate ? new Date(todoForm.dueDate).toISOString() : undefined
    });
    createTodo(newTodo);
    setShowTodoModal(false);
    resetTodoForm();
  };

  const handleUpdateTodo = () => {
    if (!editingTodo || !todoForm.title.trim()) return;
    updateTodo({
      id: editingTodo.id,
      changes: {
        ...todoForm,
        dueDate: todoForm.dueDate ? new Date(todoForm.dueDate).toISOString() : undefined
      }
    });
    setShowTodoModal(false);
    setEditingTodo(null);
    resetTodoForm();
  };

  const handleDeleteTodo = (todoId: string) => {
    deleteTodo(todoId);
  };

  const toggleTodoComplete = (todo: TodoItem) => {
    updateTodo({
      id: todo.id,
      changes: { completed: !todo.completed }
    });
  };

  const resetTodoForm = () => {
    setTodoForm({
      title: '',
      priority: TaskPriority.MEDIUM,
      dueDate: '',
      category: ''
    });
  };

  const openEditTodo = (todo: TodoItem) => {
    setEditingTodo(todo);
    setTodoForm({
      title: todo.title,
      priority: todo.priority,
      dueDate: todo.dueDate?.split('T')[0] || '',
      category: todo.category || ''
    });
    setShowTodoModal(true);
  };

  const unreadReminders = reminders.filter(r => !r.read).length;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">任务与日程</h1>
          <p className="text-slate-400 text-sm font-medium mt-1">管理项目任务、安排拍摄日程、追踪个人待办</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowReminderPanel(!showReminderPanel)}
              className="p-3 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-indigo-600 hover:border-indigo-200 transition-all relative shadow-sm"
            >
              <Bell className="w-5 h-5" />
              {unreadReminders > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center">
                  {unreadReminders}
                </span>
              )}
            </button>
            {showReminderPanel && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 overflow-hidden">
                <div className="p-4 border-b border-slate-50">
                  <h3 className="font-black text-slate-800">提醒通知</h3>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {reminders.length === 0 ? (
                    <div className="p-8 text-center text-slate-400">
                      <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">暂无提醒</p>
                    </div>
                  ) : (
                    reminders.map(reminder => (
                      <div key={reminder.id} className="p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors">
                        <div className="flex items-start gap-3">
                          <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${reminder.type === 'task' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-slate-800 text-sm">{reminder.title}</p>
                            <p className="text-slate-500 text-xs mt-1">{reminder.message}</p>
                            <p className="text-slate-400 text-xs mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {formatDate(reminder.dueDate, 'full')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => {
              if (viewMode === 'kanban') {
                setEditingTask(null);
                resetTaskForm();
                setShowTaskModal(true);
              } else if (viewMode === 'schedule') {
                setEditingEvent(null);
                resetEventForm();
                setShowEventModal(true);
              } else {
                setEditingTodo(null);
                resetTodoForm();
                setShowTodoModal(true);
              }
            }}
            className="flex items-center gap-2 px-4 py-3 bg-indigo-600 text-white rounded-xl font-black hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">
              {viewMode === 'kanban' ? '新建任务' : viewMode === 'schedule' ? '新建日程' : '新建待办'}
            </span>
          </button>
        </div>
      </div>

      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm inline-flex gap-1">
        {[
          { mode: 'kanban' as ViewMode, label: '任务看板', icon: <Columns className="w-4 h-4" /> },
          { mode: 'schedule' as ViewMode, label: '日程规划', icon: <Calendar className="w-4 h-4" /> },
          { mode: 'todo' as ViewMode, label: '待办清单', icon: <ListTodo className="w-4 h-4" /> }
        ].map(item => (
          <button
            key={item.mode}
            onClick={() => setViewMode(item.mode)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
              viewMode === item.mode
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {item.icon}
            <span className="hidden sm:inline">{item.label}</span>
          </button>
        ))}
      </div>

      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {Object.entries(groupedTasks).map(([status, statusTasks]) => (
            <div
              key={status}
              className="bg-slate-50 rounded-2xl p-4 md:p-6 min-h-[500px]"
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(status as TaskStatus)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-slate-800">{getStatusLabel(status as TaskStatus)}</h3>
                  <span className="px-2 py-0.5 bg-white rounded-full text-xs font-black text-slate-500 border border-slate-200">
                    {statusTasks.length}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setEditingTask(null);
                    resetTaskForm();
                    setTaskForm(f => ({ ...f, status: status as TaskStatus }));
                    setShowTaskModal(true);
                  }}
                  className="p-1.5 hover:bg-white rounded-lg transition-colors text-slate-400 hover:text-indigo-600"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                {tasksLoading ? (
                  [...Array(3)].map((_, i) => (
                    <div key={i} className="h-28 bg-white rounded-xl animate-pulse" />
                  ))
                ) : statusTasks.length === 0 ? (
                  <div className="py-8 text-center">
                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mx-auto mb-3 border border-slate-100">
                      <CheckSquare className="w-6 h-6 text-slate-300" />
                    </div>
                    <p className="text-slate-400 text-sm">暂无任务</p>
                  </div>
                ) : (
                  statusTasks.map(task => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={() => handleDragStart(task)}
                      className={`bg-white p-4 rounded-xl shadow-sm border border-slate-100 cursor-move hover:shadow-md transition-all group ${
                        draggedTask?.id === task.id ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-bold text-slate-800 text-sm flex-1 pr-2">{task.title}</h4>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEditTask(task)}
                            className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-indigo-600"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="p-1 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {task.description && (
                        <p className="text-slate-500 text-xs mb-3 line-clamp-2">{task.description}</p>
                      )}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {task.tags.map(tag => (
                          <span
                            key={tag.id}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black text-white ${tag.color}`}
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${getPriorityColor(task.priority).bg} ${getPriorityColor(task.priority).text}`}>
                          {getPriorityLabel(task.priority)}
                        </span>
                        <div className={`flex items-center gap-1 text-[10px] font-bold ${
                          isTaskOverdue(task.dueDate) ? 'text-rose-500' :
                          isTaskDueSoon(task.dueDate) ? 'text-amber-500' : 'text-slate-400'
                        }`}>
                          {isTaskOverdue(task.dueDate) && <AlertCircle className="w-3 h-3" />}
                          <Clock className="w-3 h-3" />
                          {formatDate(task.dueDate)}
                        </div>
                      </div>
                      {task.assigneeName && (
                        <div className="mt-3 pt-3 border-t border-slate-50 flex items-center gap-2">
                          <div className="w-5 h-5 bg-indigo-100 rounded-full flex items-center justify-center text-[8px] font-black text-indigo-600">
                            {task.assigneeName[0]}
                          </div>
                          <span className="text-[10px] text-slate-500 font-bold">{task.assigneeName}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'schedule' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 md:p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-500"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-center">
                <h3 className="font-black text-lg text-slate-800">
                  {currentMonth.getFullYear()}年 {MONTH_LABELS[currentMonth.getMonth()]}
                </h3>
              </div>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-500"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <button
              onClick={() => setCurrentMonth(new Date())}
              className="px-4 py-2 text-sm font-bold text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
            >
              今天
            </button>
          </div>
          <div className="grid grid-cols-7 border-b border-slate-100">
            {WEEKDAY_LABELS.map((day, idx) => (
              <div
                key={day}
                className={`p-3 text-center text-xs font-black uppercase tracking-wider ${
                  idx === 0 || idx === 6 ? 'text-rose-400' : 'text-slate-400'
                }`}
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {calendarDays.map((date, idx) => {
              const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
              const isToday = date.toDateString() === new Date().toDateString();
              const dayEvents = getEventsForDate(events, date);
              return (
                <div
                  key={idx}
                  onClick={() => {
                    setSelectedDate(date);
                    setEditingEvent(null);
                    resetEventForm();
                    setEventForm(f => ({
                      ...f,
                      startDate: date.toISOString().slice(0, 10) + 'T09:00',
                      endDate: date.toISOString().slice(0, 10) + 'T10:00'
                    }));
                    setShowEventModal(true);
                  }}
                  className={`min-h-[100px] md:min-h-[140px] p-2 border-b border-r border-slate-50 cursor-pointer hover:bg-indigo-50/50 transition-colors ${
                    isCurrentMonth ? '' : 'bg-slate-50/50'
                  }`}
                >
                  <div className={`text-sm font-black mb-1 ${
                    !isCurrentMonth ? 'text-slate-300' :
                    isToday ? 'bg-indigo-600 text-white w-7 h-7 rounded-full flex items-center justify-center' :
                    'text-slate-700'
                  }`}>
                    {date.getDate()}
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map(event => (
                      <div
                        key={event.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditEvent(event);
                        }}
                        className={`text-[10px] px-2 py-1 rounded-md font-bold truncate text-white ${getEventTypeColor(event.type).bg} hover:opacity-90 transition-opacity`}
                      >
                        {event.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-[10px] text-slate-400 font-bold pl-2">
                        +{dayEvents.length - 3} 更多
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'todo' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-black text-lg text-slate-800">我的待办</h3>
                <button
                  onClick={() => {
                    setEditingTodo(null);
                    resetTodoForm();
                    setShowTodoModal(true);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" /> 添加
                </button>
              </div>
              {todosLoading ? (
                [...Array(5)].map((_, i) => (
                  <div key={i} className="h-14 bg-slate-50 rounded-xl animate-pulse mb-3" />
                ))
              ) : todos.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <ListTodo className="w-8 h-8 text-slate-300" />
                  </div>
                  <p className="text-slate-500 font-medium">暂无待办事项</p>
                  <p className="text-slate-400 text-sm mt-1">点击上方按钮添加新待办</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {todos.map(todo => (
                    <div
                      key={todo.id}
                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all group ${
                        todo.completed
                          ? 'bg-slate-50 border-slate-100'
                          : 'bg-white border-slate-200 hover:border-indigo-200 hover:shadow-sm'
                      }`}
                    >
                      <button
                        onClick={() => toggleTodoComplete(todo)}
                        className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all shrink-0 ${
                          todo.completed
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-slate-300 hover:border-indigo-500'
                        }`}
                      >
                        {todo.completed && <CheckSquare className="w-4 h-4" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={`font-bold ${
                          todo.completed ? 'text-slate-400 line-through' : 'text-slate-800'
                        }`}>
                          {todo.title}
                        </p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-black ${getPriorityColor(todo.priority).bg} ${getPriorityColor(todo.priority).text}`}>
                            {getPriorityLabel(todo.priority)}
                          </span>
                          {todo.category && (
                            <span className="text-[10px] text-slate-400 font-bold">
                              {todo.category}
                            </span>
                          )}
                          {todo.dueDate && (
                            <span className={`text-[10px] flex items-center gap-1 font-bold ${
                              isTaskOverdue(todo.dueDate) && !todo.completed ? 'text-rose-500' : 'text-slate-400'
                            }`}>
                              <Clock className="w-3 h-3" /> {formatDate(todo.dueDate)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditTodo(todo)}
                          className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTodo(todo.id)}
                          className="p-2 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-2xl p-6 text-white shadow-xl">
              <h4 className="font-black text-lg mb-4">完成进度</h4>
              <div className="flex items-end gap-2 mb-4">
                <span className="text-4xl font-black">{completionRate}%</span>
                <span className="text-indigo-200 text-sm font-bold mb-1">今日完成率</span>
              </div>
              <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-1000"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-indigo-200">已完成 {todos.filter(t => t.completed).length}</span>
                <span className="text-indigo-200">共 {todos.length} 项</span>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <h4 className="font-black text-slate-800 mb-4">快捷添加</h4>
              <div className="space-y-3">
                {['剧本润色', '场景确认', '演员沟通', '后期审核'].map(item => (
                  <button
                    key={item}
                    onClick={() => {
                      createTodo(createNewTodo({ title: item }));
                    }}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all text-left"
                  >
                    <Plus className="w-4 h-4 text-indigo-500" />
                    <span className="text-sm font-bold text-slate-600">{item}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showTaskModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg mx-4 rounded-3xl shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <h3 className="font-black text-xl text-slate-800">
                {editingTask ? '编辑任务' : '新建任务'}
              </h3>
              <button
                onClick={() => { setShowTaskModal(false); setEditingTask(null); }}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">任务标题</label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                  placeholder="输入任务标题..."
                />
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">任务描述</label>
                <textarea
                  value={taskForm.description}
                  onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium resize-none"
                  rows={3}
                  placeholder="输入任务描述..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-black text-slate-700 mb-2">优先级</label>
                  <select
                    value={taskForm.priority}
                    onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium bg-white"
                  >
                    <option value={TaskPriority.LOW}>低优先级</option>
                    <option value={TaskPriority.MEDIUM}>中优先级</option>
                    <option value={TaskPriority.HIGH}>高优先级</option>
                    <option value={TaskPriority.URGENT}>紧急</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-black text-slate-700 mb-2">状态</label>
                  <select
                    value={taskForm.status}
                    onChange={e => setTaskForm(f => ({ ...f, status: e.target.value as TaskStatus }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium bg-white"
                  >
                    <option value={TaskStatus.TODO}>待办</option>
                    <option value={TaskStatus.IN_PROGRESS}>进行中</option>
                    <option value={TaskStatus.REVIEW}>审核中</option>
                    <option value={TaskStatus.DONE}>已完成</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">截止日期</label>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={e => setTaskForm(f => ({ ...f, dueDate: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">负责人</label>
                <input
                  type="text"
                  value={taskForm.assigneeName}
                  onChange={e => setTaskForm(f => ({ ...f, assigneeName: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                  placeholder="输入负责人姓名..."
                />
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">标签</label>
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_TAGS.map(tag => (
                    <button
                      key={tag.id}
                      onClick={() => {
                        setTaskForm(f => ({
                          ...f,
                          tags: f.tags.includes(tag.id)
                            ? f.tags.filter(t => t !== tag.id)
                            : [...f.tags, tag.id]
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-black transition-all ${
                        taskForm.tags.includes(tag.id)
                          ? `${tag.color} text-white`
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-slate-50 flex gap-3">
              <button
                onClick={() => { setShowTaskModal(false); setEditingTask(null); }}
                className="flex-1 px-6 py-3 rounded-xl border border-slate-200 font-black text-slate-600 hover:bg-slate-50 transition-all"
              >
                取消
              </button>
              <button
                onClick={editingTask ? handleUpdateTask : handleCreateTask}
                className="flex-1 px-6 py-3 rounded-xl bg-indigo-600 text-white font-black hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
              >
                {editingTask ? '保存修改' : '创建任务'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEventModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg mx-4 rounded-3xl shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <h3 className="font-black text-xl text-slate-800">
                {editingEvent ? '编辑日程' : '新建日程'}
              </h3>
              <button
                onClick={() => { setShowEventModal(false); setEditingEvent(null); }}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">日程标题</label>
                <input
                  type="text"
                  value={eventForm.title}
                  onChange={e => setEventForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                  placeholder="输入日程标题..."
                />
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">描述</label>
                <textarea
                  value={eventForm.description}
                  onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium resize-none"
                  rows={3}
                  placeholder="输入日程描述..."
                />
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">类型</label>
                <div className="grid grid-cols-5 gap-2">
                  {Object.values(ScheduleEventType).map(type => (
                    <button
                      key={type}
                      onClick={() => setEventForm(f => ({ ...f, type }))}
                      className={`py-2 rounded-xl text-xs font-black transition-all ${
                        eventForm.type === type
                          ? `${getEventTypeColor(type).bg} text-white`
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {getEventTypeLabel(type)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-black text-slate-700 mb-2">开始时间</label>
                  <input
                    type="datetime-local"
                    value={eventForm.startDate}
                    onChange={e => setEventForm(f => ({ ...f, startDate: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                  />
                </div>
                <div>
                  <label className="block text-sm font-black text-slate-700 mb-2">结束时间</label>
                  <input
                    type="datetime-local"
                    value={eventForm.endDate}
                    onChange={e => setEventForm(f => ({ ...f, endDate: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">地点</label>
                <input
                  type="text"
                  value={eventForm.location}
                  onChange={e => setEventForm(f => ({ ...f, location: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                  placeholder="输入地点..."
                />
              </div>
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                <div>
                  <p className="font-bold text-slate-800 text-sm">开启提醒</p>
                  <p className="text-slate-400 text-xs">提前发送日程提醒</p>
                </div>
                <button
                  onClick={() => setEventForm(f => ({ ...f, reminder: !f.reminder }))}
                  className={`w-12 h-7 rounded-full transition-all ${
                    eventForm.reminder ? 'bg-indigo-600' : 'bg-slate-300'
                  }`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    eventForm.reminder ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </button>
              </div>
              {eventForm.reminder && (
                <div>
                  <label className="block text-sm font-black text-slate-700 mb-2">提前提醒时间（分钟）</label>
                  <select
                    value={eventForm.reminderMinutes}
                    onChange={e => setEventForm(f => ({ ...f, reminderMinutes: Number(e.target.value) }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium bg-white"
                  >
                    <option value={5}>5 分钟</option>
                    <option value={15}>15 分钟</option>
                    <option value={30}>30 分钟</option>
                    <option value={60}>1 小时</option>
                    <option value={1440}>1 天</option>
                  </select>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-slate-50 flex gap-3">
              <button
                onClick={() => { setShowEventModal(false); setEditingEvent(null); }}
                className="flex-1 px-6 py-3 rounded-xl border border-slate-200 font-black text-slate-600 hover:bg-slate-50 transition-all"
              >
                取消
              </button>
              <button
                onClick={editingEvent ? handleUpdateEvent : handleCreateEvent}
                className="flex-1 px-6 py-3 rounded-xl bg-indigo-600 text-white font-black hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
              >
                {editingEvent ? '保存修改' : '创建日程'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showTodoModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md mx-4 rounded-3xl shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <h3 className="font-black text-xl text-slate-800">
                {editingTodo ? '编辑待办' : '新建待办'}
              </h3>
              <button
                onClick={() => { setShowTodoModal(false); setEditingTodo(null); }}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">待办内容</label>
                <input
                  type="text"
                  value={todoForm.title}
                  onChange={e => setTodoForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                  placeholder="输入待办内容..."
                />
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">优先级</label>
                <div className="grid grid-cols-4 gap-2">
                  {Object.values(TaskPriority).map(priority => (
                    <button
                      key={priority}
                      onClick={() => setTodoForm(f => ({ ...f, priority }))}
                      className={`py-2 rounded-xl text-xs font-black transition-all ${
                        todoForm.priority === priority
                          ? `${getPriorityColor(priority).bg} ${getPriorityColor(priority).text}`
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {getPriorityLabel(priority)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">截止日期（可选）</label>
                <input
                  type="date"
                  value={todoForm.dueDate}
                  onChange={e => setTodoForm(f => ({ ...f, dueDate: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-black text-slate-700 mb-2">分类（可选）</label>
                <input
                  type="text"
                  value={todoForm.category}
                  onChange={e => setTodoForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
                  placeholder="如：工作、生活、学习..."
                />
              </div>
            </div>
            <div className="p-6 border-t border-slate-50 flex gap-3">
              <button
                onClick={() => { setShowTodoModal(false); setEditingTodo(null); }}
                className="flex-1 px-6 py-3 rounded-xl border border-slate-200 font-black text-slate-600 hover:bg-slate-50 transition-all"
              >
                取消
              </button>
              <button
                onClick={editingTodo ? handleUpdateTodo : handleCreateTodo}
                className="flex-1 px-6 py-3 rounded-xl bg-indigo-600 text-white font-black hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
              >
                {editingTodo ? '保存修改' : '添加待办'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskSchedule;
