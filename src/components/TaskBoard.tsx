
import React, { useState, useEffect } from 'react';
import { Task, TaskStatus, TaskPriority } from '@/types';
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  moveTask,
  formatDate,
  getPriorityColor,
  getPriorityLabel,
  isTaskDueSoon,
  isTaskOverdue,
} from '@/utils/taskLogic';
import { Plus, Calendar, User, Tag, MoreHorizontal, Edit3, Trash2, X, Clock, AlertTriangle } from 'lucide-react';

// 任务看板列配置
const BOARD_COLUMNS: { status: TaskStatus; title: string; color: string }[] = [
  { status: 'todo', title: '待办', color: 'bg-slate-500' },
  { status: 'in-progress', title: '进行中', color: 'bg-indigo-500' },
  { status: 'review', title: '待审核', color: 'bg-amber-500' },
  { status: 'done', title: '已完成', color: 'bg-emerald-500' },
];

interface TaskBoardProps {
  onTaskUpdate?: () => void;
}

// 任务看板组件 - 用于管理项目任务的看板视图
const TaskBoard: React.FC<TaskBoardProps> = ({ onTaskUpdate }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [taskData, setTaskData] = useState({
    title: '',
    description: '',
    priority: 'medium' as TaskPriority,
    status: 'todo' as TaskStatus,
    projectTitle: '',
    assignee: '',
    dueDate: '',
  });

  // 初始化加载任务
  useEffect(() => {
    loadTasks();
  }, []);

  // 加载任务列表
  const loadTasks = () => {
    setTasks(getTasks());
  };

  // 处理打开创建任务弹窗
  const handleOpenCreateModal = () => {
    setEditingTask(null);
    setTaskData({
      title: '',
      description: '',
      priority: 'medium',
      status: 'todo',
      projectTitle: '',
      assignee: '',
      dueDate: '',
    });
    setIsModalOpen(true);
  };

  // 处理打开编辑任务弹窗
  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setTaskData({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      status: task.status,
      projectTitle: task.projectTitle || '',
      assignee: task.assignee || '',
      dueDate: task.dueDate || '',
    });
    setIsModalOpen(true);
  };

  // 处理提交任务表单
  const handleSubmit = async () => {
    if (!taskData.title) return;

    if (editingTask) {
      await updateTask(editingTask.id, taskData);
    } else {
      await createTask(taskData);
    }
    setIsModalOpen(false);
    loadTasks();
    onTaskUpdate?.();
  };

  // 处理删除任务
  const handleDelete = (taskId: string) => {
    if (window.confirm('确定要删除这个任务吗？')) {
      deleteTask(taskId);
      loadTasks();
      onTaskUpdate?.();
    }
  };

  // 处理任务拖动开始
  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  // 处理任务拖放到新列
  const handleDrop = (newStatus: TaskStatus) => {
    if (draggedTask) {
      moveTask(draggedTask.id, newStatus);
      setDraggedTask(null);
      loadTasks();
      onTaskUpdate?.();
    }
  };

  // 获取指定状态的任务
  const getTasksByStatus = (status: TaskStatus): Task[] => {
    return tasks.filter(t => t.status === status);
  };

  // 渲染单个任务卡片
  const renderTaskCard = (task: Task) => (
    <div
      key={task.id}
      draggable
      onDragStart={() => handleDragStart(task)}
      className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing group"
    >
      <div className="flex items-start justify-between mb-2">
        <h4 className="font-bold text-sm text-slate-800 flex-1 pr-2 line-clamp-2">{task.title}</h4>
        <div className="relative">
          <button className="p-1 text-slate-400 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
            <MoreHorizontal className="w-4 h-4" />
          </button>
          <div className="absolute right-0 top-6 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-10 hidden group-hover:block">
            <button
              onClick={() => handleOpenEditModal(task)}
              className="w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2"
            >
              <Edit3 className="w-3 h-3" /> 编辑
            </button>
            <button
              onClick={() => handleDelete(task.id)}
              className="w-full px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2"
            >
              <Trash2 className="w-3 h-3" /> 删除
            </button>
          </div>
        </div>
      </div>

      {task.description && (
        <p className="text-xs text-slate-500 mb-3 line-clamp-2">{task.description}</p>
      )}

      <div className="flex flex-wrap gap-1.5 mb-3">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${getPriorityColor(task.priority)}`}>
          {getPriorityLabel(task.priority)}
        </span>
        {task.tags?.map((tag, index) => (
          <span key={index} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
            {tag}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-400">
        {task.assignee && (
          <div className="flex items-center gap-1">
            <User className="w-3 h-3" />
            <span>{task.assignee}</span>
          </div>
        )}
        {task.dueDate && (
          <div className={`flex items-center gap-1 ${isTaskOverdue(task) ? 'text-rose-500' : isTaskDueSoon(task) ? 'text-amber-500' : ''}`}>
            {isTaskOverdue(task) ? (
              <AlertTriangle className="w-3 h-3" />
            ) : (
              <Calendar className="w-3 h-3" />
            )}
            <span>{formatDate(task.dueDate)}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* 表头 */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black text-slate-800">任务看板</h3>
          <p className="text-sm text-slate-400 font-medium mt-1">拖拽任务卡片来更新状态</p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-indigo-100"
        >
          <Plus className="w-4 h-4" /> 新建任务
        </button>
      </div>

      {/* 看板区域 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {BOARD_COLUMNS.map((column) => (
          <div
            key={column.status}
            className="bg-slate-100 rounded-2xl p-4 min-h-[400px]"
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(column.status)}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-3 h-3 rounded-full ${column.color}`}></div>
              <h4 className="font-bold text-sm text-slate-700">{column.title}</h4>
              <span className="ml-auto bg-white px-2 py-0.5 rounded-full text-[10px] font-black text-slate-500">
                {getTasksByStatus(column.status).length}
              </span>
            </div>
            <div className="space-y-3">
              {getTasksByStatus(column.status).map(renderTaskCard)}
              {getTasksByStatus(column.status).length === 0 && (
                <div className="text-center py-8 text-slate-400 text-xs font-medium border-2 border-dashed border-slate-200 rounded-xl">
                  拖放任务到此
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 创建/编辑任务弹窗 */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg p-8 rounded-3xl shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-800">
                {editingTask ? '编辑任务' : '新建任务'}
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
                  任务标题
                </label>
                <input
                  type="text"
                  placeholder="输入任务标题..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                  value={taskData.title}
                  onChange={(e) => setTaskData({ ...taskData, title: e.target.value })}
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                  任务描述
                </label>
                <textarea
                  placeholder="描述任务详情..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-sm h-24 resize-none"
                  value={taskData.description}
                  onChange={(e) => setTaskData({ ...taskData, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    优先级
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                    value={taskData.priority}
                    onChange={(e) => setTaskData({ ...taskData, priority: e.target.value as TaskPriority })}
                  >
                    <option value="low">低优先级</option>
                    <option value="medium">中优先级</option>
                    <option value="high">高优先级</option>
                    <option value="urgent">紧急</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    状态
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                    value={taskData.status}
                    onChange={(e) => setTaskData({ ...taskData, status: e.target.value as TaskStatus })}
                  >
                    <option value="todo">待办</option>
                    <option value="in-progress">进行中</option>
                    <option value="review">待审核</option>
                    <option value="done">已完成</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    项目
                  </label>
                  <input
                    type="text"
                    placeholder="所属项目..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                    value={taskData.projectTitle}
                    onChange={(e) => setTaskData({ ...taskData, projectTitle: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                    负责人
                  </label>
                  <input
                    type="text"
                    placeholder="任务负责人..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                    value={taskData.assignee}
                    onChange={(e) => setTaskData({ ...taskData, assignee: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">
                  截止日期
                </label>
                <input
                  type="date"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                  value={taskData.dueDate}
                  onChange={(e) => setTaskData({ ...taskData, dueDate: e.target.value })}
                />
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
                disabled={!taskData.title}
                className={`flex-[2] py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-xl shadow-indigo-100 transition-all text-sm ${!taskData.title ? 'opacity-50 cursor-not-allowed' : 'hover:bg-indigo-700 active:scale-95'}`}
              >
                {editingTask ? '保存变更' : '创建任务'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskBoard;
