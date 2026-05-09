
import React, { useState, useEffect } from 'react';
import { TodoItem } from '@/types';
import {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  toggleTodo,
  getTodoCategories,
  formatDate,
} from '@/utils/taskLogic';
import { Plus, Check, Trash2, Calendar, Tag, Edit3, X, ChevronDown } from 'lucide-react';

interface TodoListProps {
  onTodoUpdate?: () => void;
}

// 待办清单组件 - 帮助个人梳理待办事项的清单
const TodoList: React.FC<TodoListProps> = ({ onTodoUpdate }) => {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [newTodoCategory, setNewTodoCategory] = useState('');
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [showCompleted, setShowCompleted] = useState(true);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);
  const [editTitle, setEditTitle] = useState('');

  // 初始化加载待办
  useEffect(() => {
    loadTodos();
  }, []);

  // 加载待办列表
  const loadTodos = () => {
    setTodos(getTodos());
  };

  // 获取所有分类
  const categories = getTodoCategories();

  // 处理创建新待办
  const handleCreateTodo = () => {
    if (!newTodoTitle.trim()) return;
    createTodo(newTodoTitle.trim(), newTodoCategory || undefined);
    setNewTodoTitle('');
    setNewTodoCategory('');
    loadTodos();
    onTodoUpdate?.();
  };

  // 处理键盘回车创建待办
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCreateTodo();
    }
  };

  // 处理切换待办完成状态
  const handleToggleTodo = (todoId: string) => {
    toggleTodo(todoId);
    loadTodos();
    onTodoUpdate?.();
  };

  // 处理删除待办
  const handleDeleteTodo = (todoId: string) => {
    if (window.confirm('确定要删除这个待办吗？')) {
      deleteTodo(todoId);
      loadTodos();
      onTodoUpdate?.();
    }
  };

  // 处理打开编辑待办
  const handleOpenEdit = (todo: TodoItem) => {
    setEditingTodo(todo);
    setEditTitle(todo.title);
  };

  // 处理保存编辑
  const handleSaveEdit = () => {
    if (editingTodo && editTitle.trim()) {
      updateTodo(editingTodo.id, { title: editTitle.trim() });
      setEditingTodo(null);
      setEditTitle('');
      loadTodos();
      onTodoUpdate?.();
    }
  };

  // 过滤待办列表
  const filteredTodos = todos.filter((todo) => {
    if (!showCompleted && todo.completed) return false;
    if (filterCategory && todo.category !== filterCategory) return false;
    return true;
  });

  // 分离未完成和已完成的待办
  const uncompletedTodos = filteredTodos.filter((t) => !t.completed);
  const completedTodos = filteredTodos.filter((t) => t.completed);

  // 获取分类颜色
  const getCategoryColor = (category?: string): string => {
    const colorMap: Record<string, string> = {
      工作: 'bg-indigo-100 text-indigo-600',
      沟通: 'bg-emerald-100 text-emerald-600',
      准备: 'bg-amber-100 text-amber-600',
      生活: 'bg-rose-100 text-rose-600',
    };
    return category ? colorMap[category] || 'bg-slate-100 text-slate-600' : 'bg-slate-100 text-slate-600';
  };

  // 渲染单个待办项
  const renderTodoItem = (todo: TodoItem) => (
    <div
      key={todo.id}
      className={`p-4 bg-slate-50 rounded-2xl hover:shadow-md transition-all group ${
        todo.completed ? 'opacity-70' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        {/* 完成复选框 */}
        <button
          onClick={() => handleToggleTodo(todo.id)}
          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0 ${
            todo.completed
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'border-slate-300 hover:border-indigo-500'
          }`}
        >
          {todo.completed && <Check className="w-3 h-3" />}
        </button>

        {/* 待待内容 */}
        <div className="flex-1 min-w-0">
          {editingTodo?.id === todo.id ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                autoFocus
                onKeyPress={(e) => e.key === 'Enter' && handleSaveEdit()}
              />
              <button
                onClick={handleSaveEdit}
                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={() => setEditingTodo(null)}
                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <p className={`font-bold text-sm ${todo.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                {todo.title}
              </p>
              <div className="flex items-center gap-3 mt-2">
                {todo.category && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${getCategoryColor(todo.category)}`}>
                    {todo.category}
                  </span>
                )}
                {todo.dueDate && (
                  <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                    <Calendar className="w-3 h-3" />
                    {formatDate(todo.dueDate)}
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {!todo.completed && (
            <button
              onClick={() => handleOpenEdit(todo)}
              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => handleDeleteTodo(todo.id)}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* 表头 */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black text-slate-800">待办清单</h3>
          <p className="text-sm text-slate-400 font-medium mt-1">
            {uncompletedTodos.length} 项待完成
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              showCompleted
                ? 'bg-indigo-100 text-indigo-600'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            {showCompleted ? '隐藏已完成' : '显示已完成'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 待待待待待 */}
        <div className="lg:col-span-2 space-y-4">
          {/* 新增待待 */}
          <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="添加新待办..."
                className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                onKeyPress={handleKeyPress}
              />
              <input
                type="text"
                placeholder="分类（可选）"
                className="w-28 px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
                value={newTodoCategory}
                onChange={(e) => setNewTodoCategory(e.target.value)}
              />
              <button
                onClick={handleCreateTodo}
                disabled={!newTodoTitle.trim()}
                className={`px-4 py-3 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
                  newTodoTitle.trim()
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 shadow-lg shadow-indigo-100'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Plus className="w-4 h-4" /> 添加
              </button>
            </div>
          </div>

          {/* 待待待列表 */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
            <div className="space-y-3">
              {uncompletedTodos.length > 0 ? (
                uncompletedTodos.map(renderTodoItem)
              ) : (
                <div className="text-center py-12">
                  <div className="text-4xl mb-4">✅</div>
                  <p className="text-sm font-bold text-slate-500">暂无待办事项</p>
                  <p className="text-xs text-slate-400 mt-1">添加一个新的待办开始工作吧</p>
                </div>
              )}
            </div>

            {/* 已完成待待 */}
            {completedTodos.length > 0 && (
              <>
                <div className="flex items-center gap-2 mt-6 mb-4 pt-4 border-t border-slate-100">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-wider">
                    已完成 ({completedTodos.length})
                  </span>
                </div>
                <div className="space-y-2">
                  {completedTodos.map(renderTodoItem)}
                </div>
              </>
            )}
          </div>
        </div>

        {/* 待待分类统计 */}
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
            <h4 className="font-black text-sm text-slate-800 mb-4">分类筛选</h4>
            <div className="space-y-2">
              <button
                onClick={() => setFilterCategory(null)}
                className={`w-full px-4 py-3 rounded-xl font-bold text-sm text-left transition-all flex items-center justify-between ${
                  filterCategory === null
                    ? 'bg-indigo-100 text-indigo-600'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>全部</span>
                <span className="text-xs">{todos.length}</span>
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setFilterCategory(category)}
                  className={`w-full px-4 py-3 rounded-xl font-bold text-sm text-left transition-all flex items-center justify-between ${
                    filterCategory === category
                      ? 'bg-indigo-100 text-indigo-600'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5" />
                    {category}
                  </span>
                  <span className="text-xs">
                    {todos.filter((t) => t.category === category).length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 统计信息 */}
          <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-3xl p-6 shadow-lg text-white">
            <h4 className="font-black text-lg mb-4">今日统计</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/20 rounded-2xl p-4 text-center">
                <p className="text-3xl font-black">{uncompletedTodos.length}</p>
                <p className="text-xs font-bold text-white/70 mt-1">待完成</p>
              </div>
              <div className="bg-white/20 rounded-2xl p-4 text-center">
                <p className="text-3xl font-black">
                  {todos.length > 0
                    ? Math.round((completedTodos.length / todos.length) * 100)
                    : 0}%
                </p>
                <p className="text-xs font-bold text-white/70 mt-1">完成率</p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-white/20">
              <p className="text-xs font-bold text-white/70">
                共 {todos.length} 项待办，已完成 {completedTodos.length} 项
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TodoList;
