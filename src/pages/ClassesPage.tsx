import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ClassSession, Course } from '../types';
import {
  GraduationCap, Plus, BookOpen, Clock, CheckCircle2,
  AlertCircle, BarChart2, Check, X, Trash2, Filter
} from 'lucide-react';

interface ClassesPageProps {
  onRefreshAll: () => void;
  onOpenQuickAdd: (tab?: 'class') => void;
}

export const ClassesPage: React.FC<ClassesPageProps> = ({
  onRefreshAll,
  onOpenQuickAdd,
}) => {
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeTab, setActiveTab] = useState<'classes' | 'analytics' | 'courses'>('classes');
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // New course modal state
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseInstructor, setNewCourseInstructor] = useState('');
  const [showAddCourse, setShowAddCourse] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [clsRes, courseRes, analRes] = await Promise.all([
        api.getClasses(),
        api.getCourses(),
        api.getClassesAnalytics(),
      ]);
      setClasses(clsRes);
      setCourses(courseRes);
      setAnalytics(analRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChecklist = async (classId: string, field: 'attended' | 'recordingWatched' | 'notesCompleted' | 'revisionCompleted' | 'practiceCompleted', curVal: number) => {
    try {
      await api.updateClassChecklist(classId, { [field]: !curVal });
      await loadData();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteClass = async (id: string) => {
    if (!window.confirm('Delete this class session?')) return;
    try {
      await api.deleteClass(id);
      await loadData();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim()) return;
    try {
      await api.createCourse({
        title: newCourseTitle.trim(),
        instructor: newCourseInstructor.trim(),
        color: '#06b6d4',
        icon: 'GraduationCap',
      });
      setNewCourseTitle('');
      setNewCourseInstructor('');
      setShowAddCourse(false);
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-cyan-400" />
            <span>Online Class Tracker & Subject Analytics</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Track live sessions, recorded lectures, lecture notes, revision and problem practice
          </p>
        </div>
        <div className="flex gap-2 self-start sm:self-auto">
          <button
            onClick={() => onOpenQuickAdd('class')}
            className="flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-cyan-950 hover:bg-cyan-500 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Add Class</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl bg-neutral-900/60 p-1 border border-neutral-800 text-xs font-medium w-full sm:w-80">
        <button
          onClick={() => setActiveTab('classes')}
          className={`flex-1 py-1.5 rounded-lg transition ${
            activeTab === 'classes' ? 'bg-neutral-800 text-cyan-300 font-semibold' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Classes ({classes.length})
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex-1 py-1.5 rounded-lg transition ${
            activeTab === 'analytics' ? 'bg-neutral-800 text-cyan-300 font-semibold' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Subject Analytics
        </button>
        <button
          onClick={() => setActiveTab('courses')}
          className={`flex-1 py-1.5 rounded-lg transition ${
            activeTab === 'courses' ? 'bg-neutral-800 text-cyan-300 font-semibold' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Courses ({courses.length})
        </button>
      </div>

      {/* TAB 1: CLASSES LIST */}
      {activeTab === 'classes' && (
        <div className="space-y-3">
          {classes.length === 0 ? (
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-12 text-center text-xs text-neutral-500">
              No online classes recorded. Add a class to start tracking!
            </div>
          ) : (
            classes.map(c => (
              <div
                key={c.id}
                className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 transition hover:border-neutral-700 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                        {c.subject}
                      </span>
                      <span className="rounded bg-neutral-800 px-1.5 py-0.2 text-[10px] font-mono text-neutral-400 border border-neutral-700">
                        Class #{c.classNumber}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white mt-1">
                      {c.chapter || `Lecture Session #${c.classNumber}`}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-400 mt-1">
                      <span>📅 {c.date}</span>
                      {c.scheduledTime && <span>🕒 {c.scheduledTime}</span>}
                      <span>⏱️ {c.durationMinutes} mins</span>
                      {c.teacher && <span>👨‍🏫 {c.teacher}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                      c.status === 'COMPLETED' ? 'bg-emerald-950 text-emerald-400 border-emerald-900' :
                      c.status === 'MISSED' ? 'bg-rose-950 text-rose-400 border-rose-900' :
                      c.status === 'PARTIALLY COMPLETED' ? 'bg-amber-950 text-amber-400 border-amber-900' :
                      'bg-neutral-800 text-neutral-300 border-neutral-700'
                    }`}>
                      {c.status}
                    </span>
                    <button
                      onClick={() => handleDeleteClass(c.id)}
                      className="p-1 text-neutral-500 hover:text-rose-400 transition"
                      title="Delete Class"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* 5-item Checklist */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 border-t border-neutral-800/80 text-xs">
                  <button
                    onClick={() => handleToggleChecklist(c.id, 'attended', c.attended)}
                    className={`flex items-center gap-1.5 p-2 rounded-lg border text-left transition ${
                      c.attended ? 'bg-cyan-950/40 border-cyan-800/60 text-cyan-200' : 'bg-neutral-950 border-neutral-800/80 text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    <span className={`h-4 w-4 rounded flex items-center justify-center text-[10px] ${c.attended ? 'bg-cyan-500 text-black font-bold' : 'border border-neutral-700'}`}>
                      {c.attended && '✓'}
                    </span>
                    <span className="font-medium text-[11px]">Attendance</span>
                  </button>

                  <button
                    onClick={() => handleToggleChecklist(c.id, 'recordingWatched', c.recordingWatched)}
                    className={`flex items-center gap-1.5 p-2 rounded-lg border text-left transition ${
                      c.recordingWatched ? 'bg-cyan-950/40 border-cyan-800/60 text-cyan-200' : 'bg-neutral-950 border-neutral-800/80 text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    <span className={`h-4 w-4 rounded flex items-center justify-center text-[10px] ${c.recordingWatched ? 'bg-cyan-500 text-black font-bold' : 'border border-neutral-700'}`}>
                      {c.recordingWatched && '✓'}
                    </span>
                    <span className="font-medium text-[11px]">Recording</span>
                  </button>

                  <button
                    onClick={() => handleToggleChecklist(c.id, 'notesCompleted', c.notesCompleted)}
                    className={`flex items-center gap-1.5 p-2 rounded-lg border text-left transition ${
                      c.notesCompleted ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200' : 'bg-neutral-950 border-neutral-800/80 text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    <span className={`h-4 w-4 rounded flex items-center justify-center text-[10px] ${c.notesCompleted ? 'bg-emerald-500 text-black font-bold' : 'border border-neutral-700'}`}>
                      {c.notesCompleted && '✓'}
                    </span>
                    <span className="font-medium text-[11px]">Notes</span>
                  </button>

                  <button
                    onClick={() => handleToggleChecklist(c.id, 'revisionCompleted', c.revisionCompleted)}
                    className={`flex items-center gap-1.5 p-2 rounded-lg border text-left transition ${
                      c.revisionCompleted ? 'bg-purple-950/40 border-purple-800/60 text-purple-200' : 'bg-neutral-950 border-neutral-800/80 text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    <span className={`h-4 w-4 rounded flex items-center justify-center text-[10px] ${c.revisionCompleted ? 'bg-purple-500 text-black font-bold' : 'border border-neutral-700'}`}>
                      {c.revisionCompleted && '✓'}
                    </span>
                    <span className="font-medium text-[11px]">Revision (+8p)</span>
                  </button>

                  <button
                    onClick={() => handleToggleChecklist(c.id, 'practiceCompleted', c.practiceCompleted)}
                    className={`flex items-center gap-1.5 p-2 rounded-lg border text-left transition ${
                      c.practiceCompleted ? 'bg-amber-950/40 border-amber-800/60 text-amber-200' : 'bg-neutral-950 border-neutral-800/80 text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    <span className={`h-4 w-4 rounded flex items-center justify-center text-[10px] ${c.practiceCompleted ? 'bg-amber-500 text-black font-bold' : 'border border-neutral-700'}`}>
                      {c.practiceCompleted && '✓'}
                    </span>
                    <span className="font-medium text-[11px]">Practice (+5p)</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: SUBJECT ANALYTICS */}
      {activeTab === 'analytics' && analytics && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Total Classes</span>
              <div className="text-2xl font-bold text-white mt-1">{analytics.totalClasses}</div>
              <span className="text-[11px] text-neutral-500">{analytics.completedClasses} completed</span>
            </div>
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Attendance %</span>
              <div className="text-2xl font-bold text-cyan-400 mt-1">{analytics.attendanceRate}%</div>
              <span className="text-[11px] text-neutral-500">Real verified rate</span>
            </div>
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Class Hours</span>
              <div className="text-2xl font-bold text-purple-400 mt-1">{analytics.totalClassHours}h</div>
              <span className="text-[11px] text-neutral-500">Dedicated lecture time</span>
            </div>
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Backlog Classes</span>
              <div className="text-2xl font-bold text-rose-400 mt-1">{analytics.backlogClasses}</div>
              <span className="text-[11px] text-neutral-500">{analytics.missedClasses} missed total</span>
            </div>
          </div>

          {/* Per-Subject Breakdown */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Subject-Wise Performance Breakdown</h3>
            <div className="space-y-3">
              {analytics.subjectStats?.map((sub: any) => {
                const completionRate = sub.total ? Math.round((sub.completed / sub.total) * 100) : 0;
                return (
                  <div key={sub.subject} className="rounded-lg border border-neutral-800/80 bg-neutral-950/40 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-white text-sm">{sub.subject}</span>
                        <span className="text-xs text-neutral-500 ml-2 font-mono">
                          {sub.completed}/{sub.total} classes completed ({Math.round(sub.totalMinutes / 60)}h)
                        </span>
                      </div>
                      <span className="text-xs font-bold text-cyan-400">{completionRate}%</span>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-2 w-full rounded-full bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-teal-400 rounded-full transition-all duration-300"
                        style={{ width: `${completionRate}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-4 text-[11px] text-neutral-400 pt-1">
                      <span>✓ Revised: <strong className="text-neutral-200">{sub.revised}</strong></span>
                      <span>✓ Practiced: <strong className="text-neutral-200">{sub.practiced}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COURSES MANAGER */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white">Registered Courses & Subjects</h3>
            <button
              onClick={() => setShowAddCourse(true)}
              className="flex items-center gap-1.5 rounded-lg bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-700 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Course</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {courses.map(co => (
              <div key={co.id} className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 space-y-1.5">
                <div className="flex items-start justify-between">
                  <h4 className="font-bold text-white text-sm">{co.title}</h4>
                  <button
                    onClick={async () => {
                      if (confirm(`Delete course ${co.title}?`)) {
                        await api.deleteCourse(co.id);
                        await loadData();
                      }
                    }}
                    className="text-neutral-500 hover:text-rose-400 p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {co.instructor && <p className="text-xs text-neutral-400">Instructor: {co.instructor}</p>}
                {co.description && <p className="text-xs text-neutral-500 line-clamp-2">{co.description}</p>}
              </div>
            ))}
          </div>

          {showAddCourse && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
              <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl text-neutral-100">
                <h3 className="text-base font-bold text-white mb-3">Add New Course</h3>
                <form onSubmit={handleCreateCourse} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-neutral-400 mb-1">Course Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. SSC General Studies / GK"
                      value={newCourseTitle}
                      onChange={e => setNewCourseTitle(e.target.value)}
                      className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Instructor / Platform</label>
                    <input
                      type="text"
                      placeholder="e.g. Testbook / Khan Sir"
                      value={newCourseInstructor}
                      onChange={e => setNewCourseInstructor(e.target.value)}
                      className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-4 border-t border-neutral-800">
                    <button
                      type="button"
                      onClick={() => setShowAddCourse(false)}
                      className="rounded-lg bg-neutral-900 px-3 py-1.5 text-neutral-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-cyan-600 px-4 py-1.5 font-semibold text-white hover:bg-cyan-500"
                    >
                      Create
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
