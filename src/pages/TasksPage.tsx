import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Task, Category, Priority, TaskStatus } from '../types';
import {
  CheckSquare, Plus, Search, Filter, Trash2, Edit3,
  CheckCircle2, Circle, Clock, Calendar, AlertCircle
} from 'lucide-react';

interface TasksPageProps {
  onRefreshAll: () => void;
  onOpenQuickAdd: (tab?: 'task') => void;
}

export const TasksPage: React.FC<TasksPageProps> = ({
  onRefreshAll,
  onOpenQuickAdd,
}) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterPriority, setFilterPriority] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Edit task modal
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  useEffect(() => {
    loadTasks();
    api.getCategories().then(setCategories).catch(console.error);
  }, []);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const res = await api.getTasks();
      setTasks(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (id: string) => {
    try {
      await api.toggleTask(id);
      await loadTasks();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.deleteTask(id);
      await loadTasks();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    try {
      await api.updateTask(editingTask.id, editingTask);
      setEditingTask(null);
      await loadTasks();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  // Filter tasks
  const filteredTasks = tasks.filter(t => {
    if (filterStatus === 'TODO' && t.status !== 'TODO') return false;
    if (filterStatus === 'COMPLETED' && t.status !== 'COMPLETED') return false;
    if (filterPriority !== 'ALL' && t.priority !== filterPriority) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !(t.description || '').toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-emerald-400" />
            <span>Task Manager</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Track daily, priority-weighted and recurring study & life tasks
          </p>
        </div>
        <button
          onClick={() => onOpenQuickAdd('task')}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-emerald-950 hover:bg-emerald-500 transition self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-neutral-900/60 p-3 rounded-xl border border-neutral-800">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-neutral-800 bg-neutral-950 pl-9 pr-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="TODO">To Do</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
            className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent (15 pts)</option>
            <option value="HIGH">High (10 pts)</option>
            <option value="MEDIUM">Medium (5 pts)</option>
            <option value="LOW">Low (3 pts)</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-neutral-400">Loading tasks...</div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-neutral-800/60 bg-neutral-900/30 p-12 text-center">
          <CheckSquare className="h-8 w-8 text-neutral-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-neutral-300">No tasks found</p>
          <p className="text-xs text-neutral-500 mt-1">Try adjusting filters or create a new task.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredTasks.map(task => (
            <div
              key={task.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border p-3.5 transition gap-3 ${
                task.status === 'COMPLETED'
                  ? 'border-neutral-800/40 bg-neutral-950/40 opacity-70'
                  : 'border-neutral-800 bg-neutral-900/60 hover:border-neutral-700'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <button
                  onClick={() => handleToggle(task.id)}
                  className="mt-0.5 text-neutral-500 hover:text-emerald-400 flex-shrink-0 transition"
                >
                  {task.status === 'COMPLETED' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className={`font-semibold text-sm ${task.status === 'COMPLETED' ? 'line-through text-neutral-500' : 'text-white'}`}>
                    {task.title}
                  </div>
                  {task.description && (
                    <p className="text-xs text-neutral-400 mt-0.5 line-clamp-1">{task.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-500 mt-1.5">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>{task.dueDate}</span>
                    </span>
                    {task.scheduledTime && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{task.scheduledTime}</span>
                      </span>
                    )}
                    {task.estimatedDuration > 0 && (
                      <span>⏱️ {task.estimatedDuration}m</span>
                    )}
                    {task.categoryName && (
                      <span className="rounded bg-neutral-800 px-1.5 py-0.2 text-[10px] text-neutral-300">
                        {task.categoryName}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Badge & Actions */}
              <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                  task.priority === 'URGENT' ? 'bg-rose-950 text-rose-400 border-rose-900' :
                  task.priority === 'HIGH' ? 'bg-amber-950 text-amber-400 border-amber-900' :
                  task.priority === 'MEDIUM' ? 'bg-blue-950 text-blue-400 border-blue-900' :
                  'bg-neutral-800 text-neutral-400 border-neutral-700'
                }`}>
                  {task.priority}
                </span>

                <button
                  onClick={() => setEditingTask(task)}
                  className="rounded-lg p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  title="Edit Task"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(task.id)}
                  className="rounded-lg p-1 text-neutral-400 hover:text-rose-400 hover:bg-neutral-800 transition"
                  title="Delete Task"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl text-neutral-100">
            <h3 className="text-base font-bold text-white mb-4">Edit Task</h3>
            <form onSubmit={handleUpdate} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editingTask.title}
                  onChange={e => setEditingTask({ ...editingTask, title: e.target.value })}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  value={editingTask.description || ''}
                  onChange={e => setEditingTask({ ...editingTask, description: e.target.value })}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Priority</label>
                  <select
                    value={editingTask.priority}
                    onChange={e => setEditingTask({ ...editingTask, priority: e.target.value as Priority })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2 py-2 text-white"
                  >
                    <option value="LOW">Low (3 pts)</option>
                    <option value="MEDIUM">Medium (5 pts)</option>
                    <option value="HIGH">High (10 pts)</option>
                    <option value="URGENT">Urgent (15 pts)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Status</label>
                  <select
                    value={editingTask.status}
                    onChange={e => setEditingTask({ ...editingTask, status: e.target.value as TaskStatus })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2 py-2 text-white"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={editingTask.dueDate}
                    onChange={e => setEditingTask({ ...editingTask, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Estimated Duration (m)</label>
                  <input
                    type="number"
                    value={editingTask.estimatedDuration}
                    onChange={e => setEditingTask({ ...editingTask, estimatedDuration: Number(e.target.value) })}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2 py-2 text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="rounded-lg bg-neutral-900 px-3 py-1.5 text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-500"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
