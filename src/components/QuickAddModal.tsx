import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Category, Course } from '../types';
import { X, CheckSquare, Repeat, GraduationCap, Clock, Target, Plus } from 'lucide-react';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onItemAdded: () => void;
  initialTab?: 'task' | 'habit' | 'class' | 'activity' | 'goal';
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  onClose,
  onItemAdded,
  initialTab = 'task',
}) => {
  const [activeTab, setActiveTab] = useState<'task' | 'habit' | 'class' | 'activity' | 'goal'>(initialTab);
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState('');
  const [taskPriority, setTaskPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [taskDueDate, setTaskDueDate] = useState(todayStr);
  const [taskTime, setTaskTime] = useState('');
  const [taskDuration, setTaskDuration] = useState('45');

  // Habit form state
  const [habitName, setHabitName] = useState('');
  const [habitFrequency, setHabitFrequency] = useState<'daily' | 'weekly' | 'specific_days'>('daily');
  const [habitWeight, setHabitWeight] = useState('3');
  const [habitTime, setHabitTime] = useState('08:00');

  // Class form state
  const [classSubject, setClassSubject] = useState('SSC Mathematics');
  const [classChapter, setClassChapter] = useState('');
  const [classNumber, setClassNumber] = useState('1');
  const [classDate, setClassDate] = useState(todayStr);
  const [classTime, setClassTime] = useState('10:00');
  const [classDuration, setClassDuration] = useState('90');
  const [classTeacher, setClassTeacher] = useState('');

  // Activity form state
  const [actTitle, setActTitle] = useState('Deep Work & Self Study');
  const [actType, setActType] = useState<'study' | 'class' | 'project' | 'personal'>('study');
  const [actDuration, setActDuration] = useState('60');
  const [actDate, setActDate] = useState(todayStr);

  // Goal form state
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('100');
  const [goalUnit, setGoalUnit] = useState('%');
  const [goalDeadline, setGoalDeadline] = useState('2026-12-31');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (isOpen) {
      api.getCategories().then(setCategories).catch(console.error);
      api.getCourses().then(setCourses).catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (activeTab === 'task') {
        if (!taskTitle.trim()) return;
        await api.createTask({
          title: taskTitle.trim(),
          categoryId: taskCategory || (categories[0]?.id || 'cat-study'),
          priority: taskPriority,
          dueDate: taskDueDate,
          scheduledTime: taskTime || undefined,
          estimatedDuration: Number(taskDuration) || 0,
          status: 'TODO',
        });
        setTaskTitle('');
      } else if (activeTab === 'habit') {
        if (!habitName.trim()) return;
        await api.createHabit({
          name: habitName.trim(),
          categoryId: 'cat-habits',
          frequency: habitFrequency,
          scoringWeight: Number(habitWeight) || 3,
          preferredTime: habitTime,
          startDate: todayStr,
          targetCount: 1,
          unit: 'times',
        });
        setHabitName('');
      } else if (activeTab === 'class') {
        if (!classSubject.trim()) return;
        await api.createClass({
          subject: classSubject.trim(),
          chapter: classChapter.trim(),
          classNumber: Number(classNumber) || 1,
          date: classDate,
          scheduledTime: classTime,
          durationMinutes: Number(classDuration) || 60,
          teacher: classTeacher.trim(),
          status: 'NOT STARTED',
        });
        setClassChapter('');
      } else if (activeTab === 'activity') {
        if (!actTitle.trim()) return;
        await api.createActivity({
          title: actTitle.trim(),
          activityType: actType,
          durationMinutes: Number(actDuration) || 30,
          date: actDate,
          startTime: `${actDate}T${new Date().toTimeString().slice(0, 5)}:00Z`,
        });
      } else if (activeTab === 'goal') {
        if (!goalTitle.trim()) return;
        await api.createGoal({
          title: goalTitle.trim(),
          targetValue: Number(goalTarget) || 100,
          currentValue: 0,
          unit: goalUnit,
          deadline: goalDeadline,
          status: 'IN_PROGRESS',
        });
        setGoalTitle('');
      }

      onItemAdded();
      onClose();
    } catch (err) {
      console.error('Failed to create item:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl text-neutral-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
              <Plus className="h-4 w-4" />
            </span>
            <h2 className="text-lg font-bold text-white">Quick Add</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex rounded-xl bg-neutral-900/80 p-1 border border-neutral-800 my-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('task')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              activeTab === 'task' ? 'bg-emerald-600 text-white font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            <span>Task</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('habit')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              activeTab === 'habit' ? 'bg-amber-600 text-white font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>Habit</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('class')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              activeTab === 'class' ? 'bg-cyan-600 text-white font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Class</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              activeTab === 'activity' ? 'bg-purple-600 text-white font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Study Log</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('goal')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              activeTab === 'goal' ? 'bg-rose-600 text-white font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            <span>Goal</span>
          </button>
        </div>

        {/* Dynamic Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'task' && (
            <>
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SSC Maths Percentage Problem Set #4"
                  value={taskTitle}
                  onChange={e => setTaskTitle(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={e => setTaskPriority(e.target.value as any)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="LOW">Low (3 pts)</option>
                    <option value="MEDIUM">Medium (5 pts)</option>
                    <option value="HIGH">High (10 pts)</option>
                    <option value="URGENT">Urgent (15 pts)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Category</label>
                  <select
                    value={taskCategory}
                    onChange={e => setTaskCategory(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={e => setTaskDueDate(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Time</label>
                  <input
                    type="time"
                    value={taskTime}
                    onChange={e => setTaskTime(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    value={taskDuration}
                    onChange={e => setTaskDuration(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'habit' && (
            <>
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Habit Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Read 20 pages of Current Affairs"
                  value={habitName}
                  onChange={e => setHabitName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Frequency</label>
                  <select
                    value={habitFrequency}
                    onChange={e => setHabitFrequency(e.target.value as any)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Target Time</label>
                  <input
                    type="time"
                    value={habitTime}
                    onChange={e => setHabitTime(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Score Weight</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={habitWeight}
                    onChange={e => setHabitWeight(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'class' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Subject / Course *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SSC Mathematics"
                    value={classSubject}
                    onChange={e => setClassSubject(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Chapter / Topic</label>
                  <input
                    type="text"
                    placeholder="e.g. Ratio & Proportion"
                    value={classChapter}
                    onChange={e => setClassChapter(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Class #</label>
                  <input
                    type="number"
                    min="1"
                    value={classNumber}
                    onChange={e => setClassNumber(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Date</label>
                  <input
                    type="date"
                    value={classDate}
                    onChange={e => setClassDate(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Time</label>
                  <input
                    type="time"
                    value={classTime}
                    onChange={e => setClassTime(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Duration (m)</label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    value={classDuration}
                    onChange={e => setClassDuration(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Teacher / Instructor</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. R. Sharma"
                  value={classTeacher}
                  onChange={e => setClassTeacher(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </>
          )}

          {activeTab === 'activity' && (
            <>
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Session Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Core Subject Study & Mock Test"
                  value={actTitle}
                  onChange={e => setActTitle(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Activity Type</label>
                  <select
                    value={actType}
                    onChange={e => setActType(e.target.value as any)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
                  >
                    <option value="study">Study</option>
                    <option value="class">Online Class</option>
                    <option value="project">Project / Coding</option>
                    <option value="personal">Personal Work</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Duration (mins)</label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    value={actDuration}
                    onChange={e => setActDuration(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Date</label>
                  <input
                    type="date"
                    value={actDate}
                    onChange={e => setActDate(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'goal' && (
            <>
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Goal Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Complete 100 Online Classes"
                  value={goalTitle}
                  onChange={e => setGoalTitle(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Target Value</label>
                  <input
                    type="number"
                    value={goalTarget}
                    onChange={e => setGoalTarget(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Unit</label>
                  <input
                    type="text"
                    placeholder="classes / hours / books"
                    value={goalUnit}
                    onChange={e => setGoalUnit(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Deadline</label>
                  <input
                    type="date"
                    value={goalDeadline}
                    onChange={e => setGoalDeadline(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {/* Action buttons */}
          <div className="border-t border-neutral-800 pt-4 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-neutral-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-lg hover:bg-emerald-500 transition disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save & Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
