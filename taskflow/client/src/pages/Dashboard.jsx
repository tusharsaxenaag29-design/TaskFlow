import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  PieChart, Pie, Cell,
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';
import { Calendar, AlertCircle, CheckCircle2, Clock, Users, ArrowUpRight } from 'lucide-react';
import api from '../services/api.js';
import SummaryCard from '../components/SummaryCard.jsx';
import Skeleton from '../components/Skeleton.jsx';
import PriorityBadge from '../components/PriorityBadge.jsx';
import { formatDate } from '../utils/date.js';

const STATUS_COLORS = ['#6366f1', '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b'];
const PRIORITY_COLORS = {
  LOW: '#94a3b8',
  MEDIUM: '#3b82f6',
  HIGH: '#f59e0b',
  URGENT: '#ef4444'
};

export default function Dashboard() {
  const { id } = useParams();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const loadStats = async () => {
      try {
        const res = await api.get(`/projects/${id}/stats`);
        if (isMounted) {
          setStats(res.data);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) setLoading(false);
      }
    };
    if (id) loadStats();
    return () => { isMounted = false; };
  }, [id]);

  if (loading && !stats) {
    return (
      <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-white dark:bg-slate-900 rounded-xl border animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const totalTasks = stats?.tasksByStatus?.reduce((acc, curr) => acc + curr.count, 0) || 0;
  const overdueCount = stats?.overdueCount || 0;
  const doneCount = stats?.tasksByStatus?.find((s) => s.name.toLowerCase() === 'done')?.count || 0;
  const openCount = totalTasks - doneCount;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Title */}
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Project Analytics & Health
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Track team velocity, overdue tasks, workload distribution and AI status summaries
        </p>
      </div>

      {/* Top 4 Metric KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Tasks</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{totalTasks}</p>
          </div>
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Open Tasks</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{openCount}</p>
          </div>
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Completed</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{doneCount}</p>
          </div>
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overdue</p>
            <p className={`text-2xl font-bold mt-1 ${overdueCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
              {overdueCount}
            </p>
          </div>
          <div className="p-2.5 bg-red-50 dark:bg-red-950/60 rounded-xl text-red-600 dark:text-red-400">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* AI Weekly Status Summary Card */}
      <SummaryCard projectId={parseInt(id, 10)} />

      {/* Visual Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Tasks by Status (Donut) */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
            Tasks by Status
          </h3>
          <p className="text-xs text-slate-400 mb-4">Distribution across Kanban columns</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats?.tasksByStatus || []}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {(stats?.tasksByStatus || []).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 text-xs mt-2">
            {(stats?.tasksByStatus || []).map((s, i) => (
              <div key={s.columnId || s.name || i} className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span
                  style={{ backgroundColor: STATUS_COLORS[i % STATUS_COLORS.length] }}
                  className="w-2.5 h-2.5 rounded-full"
                />
                <span>{s.name} ({s.count})</span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Tasks by Priority (Bar) */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
            Tasks by Priority
          </h3>
          <p className="text-xs text-slate-400 mb-4">Urgency levels across all stages</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.tasksByPriority || []}>
                <XAxis dataKey="priority" textAnchor="middle" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {(stats?.tasksByPriority || []).map((entry, index) => (
                    <Cell key={`p-${index}`} fill={PRIORITY_COLORS[entry.priority] || '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Workload per Member (Horizontal Bar) */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
            Workload per Member
          </h3>
          <p className="text-xs text-slate-400 mb-4">Open tasks currently assigned (excluding Done)</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={stats?.workloadPerMember || []}
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="openTasks" fill="#4f46e5" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {stats?.unassignedOpenTasks > 0 && (
            <p className="text-xs text-amber-600 dark:text-amber-400 text-center mt-2">
              Note: {stats.unassignedOpenTasks} open tasks are currently unassigned.
            </p>
          )}
        </div>

        {/* 4. Overdue Tasks Card & Detailed List */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Overdue Tasks
              </h3>
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300">
                {stats?.overdueTasks?.length || 0} items
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-3">Tasks past their target completion deadline</p>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {stats?.overdueTasks?.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 italic">
                  🎉 No overdue tasks! All deadlines are on track.
                </div>
              ) : (
                stats?.overdueTasks?.map((task) => (
                  <div
                    key={task.id}
                    className="p-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {task.title}
                      </p>
                      <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">
                        Due {formatDate(task.dueDate)} · {task.column?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge priority={task.priority} />
                      <span className="text-[11px] text-slate-500 font-medium">
                        {task.assignee?.name || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
