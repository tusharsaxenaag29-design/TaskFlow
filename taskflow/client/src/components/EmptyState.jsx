import React from 'react';
import { FolderPlus } from 'lucide-react';

export default function EmptyState({
  title = 'No tasks found',
  description = 'Get started by creating a new task or adjusting your filters.',
  action = null,
  icon: Icon = FolderPlus
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-800 my-4 bg-white/40 dark:bg-slate-900/40">
      <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 rounded-full text-indigo-600 dark:text-indigo-400 mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
