import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  History, PlusCircle, ArrowRightLeft, Edit3, Trash2,
  MessageSquare, UserPlus, UserMinus, ChevronLeft, ChevronRight
} from 'lucide-react';
import api from '../services/api.js';
import Skeleton from '../components/Skeleton.jsx';
import { formatDate, getInitials } from '../utils/date.js';

export default function Activity() {
  const { id } = useParams();
  const [activities, setActivities] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const loadActivity = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/projects/${id}/activity?page=${page}&limit=15`);
        if (isMounted) {
          setActivities(res.data.activities || []);
          setTotal(res.data.total || 0);
          setTotalPages(res.data.totalPages || 1);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) setLoading(false);
      }
    };
    if (id) loadActivity();
    return () => { isMounted = false; };
  }, [id, page]);

  const getActionIcon = (action) => {
    switch (action) {
      case 'TASK_CREATED':
        return <PlusCircle className="w-4 h-4 text-emerald-500" />;
      case 'TASK_MOVED':
        return <ArrowRightLeft className="w-4 h-4 text-blue-500" />;
      case 'TASK_UPDATED':
        return <Edit3 className="w-4 h-4 text-amber-500" />;
      case 'TASK_DELETED':
        return <Trash2 className="w-4 h-4 text-red-500" />;
      case 'COMMENT_ADDED':
        return <MessageSquare className="w-4 h-4 text-purple-500" />;
      case 'MEMBER_ADDED':
        return <UserPlus className="w-4 h-4 text-cyan-500" />;
      case 'MEMBER_REMOVED':
        return <UserMinus className="w-4 h-4 text-rose-500" />;
      default:
        return <History className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Audit Activity Trail
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Append-only historical timeline of project changes, tasks, comments, and members
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
          {total} events
        </span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="p-12 text-center text-xs text-slate-400">
          No recorded activity yet for this project.
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs">
          {activities.map((item) => (
            <div key={item.id} className="p-4 flex items-start gap-3 text-xs hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 shrink-0 mt-0.5">
                {getActionIcon(item.action)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-slate-800 dark:text-slate-200 font-medium truncate">
                    {item.details}
                  </p>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    {formatDate(item.createdAt)}
                  </span>
                </div>

                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <div
                    style={{ backgroundColor: item.user?.avatarColor || '#6366f1' }}
                    className="w-4 h-4 rounded-full flex items-center justify-center font-bold text-white text-[8px]"
                  >
                    {getInitials(item.user?.name)}
                  </div>
                  <span>{item.user?.name || 'Unknown'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-400">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
