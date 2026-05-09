
import React, { useState, useEffect } from 'react';
import { ScheduleEvent } from '@/types';
import {
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  getSchedulesByDate,
  getMonthDays,
  formatDate,
  formatTime,
  getScheduleTypeColor,
  getScheduleTypeLabel,
  getCurrentDate,
} from '@/utils/taskLogic';
import { Plus, ChevronLeft, ChevronRight, Clock, X, Calendar, Camera, Users, AlertCircle, Tag } from 'lucide-react';

interface SchedulePlannerProps {
  onScheduleUpdate?: () => void;
}

// 日程规划组件 - 用于安排拍摄时间的日程规划
const SchedulePlanner: React.FC<SchedulePlannerProps> = ({ onScheduleUpdate }) => {
  const [schedules, setSchedules] = useState<ScheduleEvent[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(getCurrentDate());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleEvent | null>(null);
  const [scheduleData, setScheduleData] = useState({
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    projectTitle: '',
    type: 'shooting' as ScheduleEvent['type'],
    reminder: 30,
  });

  // 初始化加载日程
  useEffect(() => {
    loadSchedules();
  }, []);

  // 加载日程列表
  const loadSchedules = () => {
    setSchedules(getSchedules());
  };

  // 获取当前月份的日期数组
  const monthDays = getMonthDays(currentDate.getFullYear(), currentDate.getMonth());

  // 处理切换到上一个月
  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  // 处理切换到下一个月
  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  // 处理点击日期
  const handleDateClick = (day: number) => {
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    setSelectedDate(`${year}-${month}-${dayStr}`);
  };

  // 处理打开创建日程弹窗
  const handleOpenCreateModal = () => {
    setEditingSchedule(null);
    const now = new Date(selectedDate);
    now.setHours(9, 0, 0, 0);
    const endTime = new Date(now);
    endTime.setHours(12, 0, 0, 0);

    setScheduleData({
      title: '',
      description: '',
      startTime: now.toISOString().slice(0, 16),
      endTime: endTime.toISOString().slice(0, 16),
      projectTitle: '',
      type: 'shooting',
      reminder: 30,
    });
    setIsModalOpen(true);
  };

  // 处理打开编辑日程弹窗
  const handleOpenEditModal = (schedule: ScheduleEvent) => {
    setEditingSchedule(schedule);
    setScheduleData({
      title: schedule.title,
      description: schedule.description || '',
      startTime: schedule.startTime.slice(0, 16),
      endTime: schedule.endTime.slice(0, 16),
      projectTitle: schedule.projectTitle || '',
      type: schedule.type,
      reminder: schedule.reminder || 30,
    });
    setIsModalOpen(true);
  };

  // 处理提交日程表单
  const handleSubmit = async () => {
    if (!scheduleData.title) return;

    const schedulePayload = {
      ...scheduleData,
      startTime: new Date(scheduleData.startTime).toISOString(),
      endTime: new Date(scheduleData.endTime).toISOString(),
    };

    if (editingSchedule) {
      await updateSchedule(editingSchedule.id, schedulePayload);
    } else {
      await createSchedule(schedulePayload);
    }
    setIsModalOpen(false);
    loadSchedules();
    onScheduleUpdate?.();
  };

  // 处理删除日程
  const handleDelete = (scheduleId: string) => {
    if (window.confirm('确定要删除这个日程吗？')) {
      deleteSchedule(scheduleId);
      loadSchedules();
      onScheduleUpdate?.();
    }
  };

  // 获取选中日期的日程
  const selectedDateSchedules = getSchedulesByDate(selectedDate).sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  // 检查日期是否有日程
  const hasScheduleOnDay = (day: number): ScheduleEvent[] => {
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    return getSchedulesByDate(`${year}-${month}-${dayStr}`);
  };

  // 获取日程类型图标
  const getScheduleTypeIcon = (type: ScheduleEvent['type']) => {
    switch (type) {
      case 'shooting':
        return <Camera className="w-3 h-3" />;
      case 'meeting':
        return <Users className="w-3 h-3" />;
      case 'deadline':
        return <AlertCircle className="w-3 h-3" />;
      default:
        return <Tag className="w-3 h-3" />;
    }
  };

  // 格式化日期字符串用于显示
  const formatMonthYear = () => {
    return currentDate.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
    });
  };

  // 星期几的标签
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  // 检查日期是否是今天
  const isToday = (day: number): boolean => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  // 检查日期是否被选中
  const isSelected = (day: number): boolean => {
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    return selectedDate === `${year}-${month}-${dayStr}`;
  };

  return (
    <div className="space-y-6">
      {/* 表头 */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black text-slate-800">日程规划</h3>
          <p className="text-sm text-slate-400 font-medium mt-1">安排拍摄时间和重要事项</p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-indigo-100"
        >
          <Plus className="w-4 h-4" /> 新建日程
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 日历视图 */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          {/* 日历头部 */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={handlePrevMonth}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h4 className="font-black text-lg text-slate-800">{formatMonthYear()}</h4>
            <button
              onClick={handleNextMonth}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* 星期标题 */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map((day, index) => (
              <div
                key={day}
                className={`text-center py-2 text-xs font-black uppercase tracking-wider ${
                  index === 0 ? 'text-rose-500' : index === 6 ? 'text-blue-500' : 'text-slate-400'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* 日期网格 */}
          <div className="grid grid-cols-7 gap-1">
            {monthDays.map((day, index) => (
              <div
                key={index}
                className={`aspect-square p-1 rounded-xl cursor-pointer transition-all ${
                  day === null
                    ? ''
                    : isSelected(day)
                    ? 'bg-indigo-600 text-white'
                    : isToday(day)
                    ? 'bg-indigo-100 text-indigo-600'
                    : 'hover:bg-slate-50'
                }`}
                onClick={() => day !== null && handleDateClick(day)}
              >
                {day !== null && (
                  <div className="h-full flex flex-col">
                    <span
                      className={`text-xs font-bold ${
                        isSelected(day)
                          ? 'text-white'
                          : isToday(day)
                          ? 'text-indigo-600'
                          : 'text-slate-700'
                      }`}
                    >
                      {day}
                    </span>
                    <div className="flex-1 flex flex-col justify-end gap-0.5 pb-1">
                      {hasScheduleOnDay(day).slice(0, 2).map((schedule, i) => (
                        <div
                          key={i}
                          className={`h-1.5 rounded-full ${
                            isSelected(day) ? 'bg-white/50' : getScheduleTypeColor(schedule.type)
                          }`}
                        ></div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 图例 */}
          <div className="flex items-center gap-6 mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
              <span className="text-xs font-bold text-slate-500">拍摄</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
              <span className="text-xs font-bold text-slate-500">会议</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-500"></div>
              <span className="text-xs font-bold text-slate-500">截止</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-slate-500"></div>
              <span className="text-xs font-bold text-slate-500">其他</span>
            </div>
          </div>
        </div>

        {/* 选中日期的日程列表 */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-black text-lg text-slate-800">
              {formatDate(selectedDate)}
            </h4>
            <span className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
              {selectedDateSchedules.length} 项
            </span>
          </div>

          <div className="space-y-3">
            {selectedDateSchedules.length > 0 ? (
              selectedDateSchedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className="p-4 bg-slate-50 rounded-2xl hover:shadow-md transition-all group"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg text-white ${getScheduleTypeColor(schedule.type)}`}>
                        {getScheduleTypeIcon(schedule.type)}
                      </div>
                      <div>
                        <h5 className="font-bold text-sm text-slate-800">{schedule.title}</h5>
                        <p className="text-[10px] font-bold text-slate-400">
                          {getScheduleTypeLabel(schedule.type)}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleOpenEditModal(schedule)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {schedule.description && (
                    <p className="text-xs text-slate-500 mb-3">{schedule.description}</p>
                  )}

                  <div className="flex items-center gap-3 text-[10px] text-slate-400 font-bold">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>
                        {formatTime(schedule.startTime)} - {formatTime(schedule.endTime)}
                      </span>
                    </div>
                    {schedule.projectTitle && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{schedule.projectTitle}</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleDelete(schedule.id)}
                    className="mt-3 w-full py-2 text-[10px] font-black text-rose-500 bg-rose-50 rounded-xl hover:bg-rose-100 transition-colors"
                  >
                    删除日程
                  </button>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">📅</div>
                <p className="text-sm font-bold text-slate-500">暂无日程</p>
                <p className="text-xs text-slate-400 mt-1">点击上方按钮添加新日程</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 创建/编辑日程弹窗 */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg p-8 rounded-3xl shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-800">
                {editingSchedule ? '编辑日程' : '新建日程'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                  日程标题
                </label>
                <input
                  type="text"
                  placeholder="输入日程标题..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                  value={scheduleData.title}
                  onChange={(e) => setScheduleData({ ...scheduleData, title: e.target.value })}
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                  日程描述
                </label>
                <textarea
                  placeholder="描述日程详情..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-sm h-20 resize-none"
                  value={scheduleData.description}
                  onChange={(e) => setScheduleData({ ...scheduleData, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    开始时间
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                    value={scheduleData.startTime}
                    onChange={(e) => setScheduleData({ ...scheduleData, startTime: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    结束时间
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                    value={scheduleData.endTime}
                    onChange={(e) => setScheduleData({ ...scheduleData, endTime: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    日程类型
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                    value={scheduleData.type}
                    onChange={(e) =>
                      setScheduleData({ ...scheduleData, type: e.target.value as ScheduleEvent['type'] })
                    }
                  >
                    <option value="shooting">拍摄</option>
                    <option value="meeting">会议</option>
                    <option value="deadline">截止日期</option>
                    <option value="other">其他</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    项目
                  </label>
                  <input
                    type="text"
                    placeholder="所属项目..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                    value={scheduleData.projectTitle}
                    onChange={(e) => setScheduleData({ ...scheduleData, projectTitle: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                  提前提醒（分钟）
                </label>
                <select
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                  value={scheduleData.reminder}
                  onChange={(e) => setScheduleData({ ...scheduleData, reminder: Number(e.target.value) })}
                >
                  <option value={0}>不提醒</option>
                  <option value={15}>15分钟前</option>
                  <option value={30}>30分钟前</option>
                  <option value={60}>1小时前</option>
                  <option value={120}>2小时前</option>
                  <option value={1440}>1天前</option>
                </select>
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={() => setIsModalOpen(false)}
                className="flex-1 py-3 bg-slate-100 text-slate-500 font-bold rounded-xl hover:bg-slate-200 transition-all text-sm"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={!scheduleData.title}
                className={`flex-[2] py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-xl shadow-indigo-100 transition-all text-sm ${
                  !scheduleData.title ? 'opacity-50 cursor-not-allowed' : 'hover:bg-indigo-700 active:scale-95'
                }`}
              >
                {editingSchedule ? '保存变更' : '创建日程'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchedulePlanner;
