
import React, { useState, useEffect } from 'react';
import TaskBoard from '@/components/TaskBoard';
import SchedulePlanner from '@/components/SchedulePlanner';
import TodoList from '@/components/TodoList';
import { Reminder } from '@/types';
import {
  getReminders,
  markReminderAsRead,
  markAllRemindersAsRead,
  deleteReminder,
  getUnreadReminderCount,
  checkAndGenerateReminders,
  getTaskStats,
  formatDate,
} from '@/utils/taskLogic';
import {
  LayoutDashboard,
  Calendar,
  CheckSquare,
  Bell,
  AlertTriangle,
  Clock,
  CheckCircle,
  X,
  ChevronRight,
  TrendingUp,
  ClipboardList,
  AlertCircle,
  Zap,
} from 'lucide-react';

// 任务与日程主页面 - 整合任务看板、日程规划、待办清单和提醒功能
const TaskSchedule: React.FC = () => {
  // 当前激活的标签页
  const [activeTab, setActiveTab] = useState<'board' | 'schedule' | 'todo'>('board');
  // 提醒列表
  const [reminders, setReminders] = useState<Reminder[]>([]);
  // 提醒面板是否打开
  const [isReminderPanelOpen, setIsReminderPanelOpen] = useState(false);
  // 刷新计数器，用于强制刷新子组件
  const [refreshCounter, setRefreshCounter] = useState(0);

  // 初始化加载提醒并检查是否有新提醒
  useEffect(() => {
    loadReminders();
    // 检查并生成新提醒
    const newReminders = checkAndGenerateReminders();
    if (newReminders.length > 0) {
      loadReminders();
    }
    // 每5分钟检查一次提醒
    const interval = setInterval(() => {
      checkAndGenerateReminders();
      loadReminders();
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // 加载提醒列表
  const loadReminders = () => {
    setReminders(getReminders().sort((a, b) => (a.isRead ? 1 : 0) - (b.isRead ? 1 : 0)));
  };

  // 处理标记提醒为已读
  const handleMarkAsRead = (reminderId: string) => {
    markReminderAsRead(reminderId);
    loadReminders();
  };

  // 处理标记所有提醒为已读
  const handleMarkAllAsRead = () => {
    markAllRemindersAsRead();
    loadReminders();
  };

  // 处理删除提醒
  const handleDeleteReminder = (reminderId: string) => {
    deleteReminder(reminderId);
    loadReminders();
  };

  // 处理数据更新
  const handleDataUpdate = () => {
    setRefreshCounter((prev) => prev + 1);
    // 检查是否有新提醒
    checkAndGenerateReminders();
    loadReminders();
  };

  // 获取未读提醒数量
  const unreadCount = getUnreadReminderCount();

  // 获取任务统计
  const taskStats = getTaskStats();

  // 标签页配置
  const tabs = [
    { id: 'board' as const, name: '任务看板', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'schedule' as const, name: '日程规划', icon: <Calendar className="w-4 h-4" /> },
    { id: 'todo' as const, name: '待办清单', icon: <CheckSquare className="w-4 h-4" /> },
  ];

  // 获取提醒类型图标
  const getReminderTypeIcon = (type: Reminder['type']) => {
    switch (type) {
      case 'task':
        return <ClipboardList className="w-4 h-4" />;
      case 'schedule':
        return <Calendar className="w-4 h-4" />;
      case 'todo':
        return <CheckSquare className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* 头部 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl md:text-4xl font-black text-slate-800 tracking-tight">任务与日程</h2>
          <p className="text-slate-400 font-bold mt-1 text-sm md:text-base">高效管理您的项目任务与拍摄安排</p>
        </div>
        <div className="flex items-center gap-3">
          {/* 提醒按钮 */}
          <div className="relative">
            <button
              onClick={() => setIsReminderPanelOpen(!isReminderPanelOpen)}
              className="relative p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
            >
              <Bell className="w-5 h-5 text-slate-600" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-xs font-black rounded-full flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* 提醒面板 */}
            {isReminderPanelOpen && (
              <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="font-black text-lg text-slate-800">
                    提醒中心
                    {unreadCount > 0 && (
                      <span className="ml-2 px-2 py-0.5 bg-rose-100 text-rose-600 text-xs font-black rounded-full">
                        {unreadCount} 条未读
                      </span>
                    )}
                  </h4>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
                      >
                        全部已读
                      </button>
                    )}
                    <button
                      onClick={() => setIsReminderPanelOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {reminders.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {reminders.slice(0, 10).map((reminder) => (
                        <div
                          key={reminder.id}
                          className={`p-4 hover:bg-slate-50 transition-colors ${
                            !reminder.isRead ? 'bg-indigo-50/30' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={`p-2 rounded-lg flex-shrink-0 ${
                                reminder.isUrgent
                                  ? 'bg-rose-100 text-rose-600'
                                  : reminder.isRead
                                  ? 'bg-slate-100 text-slate-400'
                                  : 'bg-indigo-100 text-indigo-600'
                              }`}
                            >
                              {reminder.isUrgent ? <AlertTriangle className="w-4 h-4" /> : getReminderTypeIcon(reminder.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h5
                                  className={`font-bold text-sm truncate ${
                                    reminder.isRead ? 'text-slate-500' : 'text-slate-800'
                                  }`}
                                >
                                  {reminder.title}
                                </h5>
                                {reminder.isUrgent && (
                                  <span className="px-1.5 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-black rounded-full flex-shrink-0">
                                    紧急
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{reminder.message}</p>
                              <p className="text-[10px] font-bold text-slate-400 mt-1 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDate(reminder.dueDate)}
                              </p>
                            </div>
                            <div className="flex flex-col gap-1 flex-shrink-0">
                              {!reminder.isRead && (
                                <button
                                  onClick={() => handleMarkAsRead(reminder.id)}
                                  className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                  title="标记已读"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteReminder(reminder.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="删除"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center">
                      <div className="text-4xl mb-3">🔔</div>
                      <p className="text-sm font-bold text-slate-500">暂无提醒</p>
                      <p className="text-xs text-slate-400 mt-1">有新的任务或日程时会在这里提醒您</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl">
              <ClipboardList className="w-5 h-5" />
            </div>
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">全部任务</span>
          </div>
          <p className="text-3xl font-black text-slate-800">{taskStats.total}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-amber-100 text-amber-600 rounded-xl">
              <Zap className="w-5 h-5" />
            </div>
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">进行中</span>
          </div>
          <p className="text-3xl font-black text-slate-800">{taskStats.inProgress}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">已完成</span>
          </div>
          <p className="text-3xl font-black text-slate-800">{taskStats.done}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-rose-100 text-rose-600 rounded-xl">
              <AlertCircle className="w-5 h-5" />
            </div>
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">即将到期</span>
          </div>
          <p className="text-3xl font-black text-rose-500">{taskStats.dueSoon + taskStats.overdue}</p>
        </div>
      </div>

      {/* 标签页导航 */}
      <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-100 inline-flex gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            {tab.icon}
            {tab.name}
          </button>
        ))}
      </div>

      {/* 内容区域 */}
      <div key={refreshCounter}>
        {activeTab === 'board' && <TaskBoard onTaskUpdate={handleDataUpdate} />}
        {activeTab === 'schedule' && <SchedulePlanner onScheduleUpdate={handleDataUpdate} />}
        {activeTab === 'todo' && <TodoList onTodoUpdate={handleDataUpdate} />}
      </div>

      {/* 点击外部关闭提醒面板 */}
      {isReminderPanelOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsReminderPanelOpen(false)}
        />
      )}
    </div>
  );
};

export default TaskSchedule;
