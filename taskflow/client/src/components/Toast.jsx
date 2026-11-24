import React from 'react';
import { useToastStore } from '../store/toastStore.js';
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react';

export default function Toast() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 p-4 rounded-lg shadow-lg border text-sm transition-all animate-in fade-in slide-in-from-bottom-2 ${
            t.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/80 dark:border-red-900 dark:text-red-200'
              : t.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/80 dark:border-emerald-900 dark:text-emerald-200'
              : 'bg-slate-900 border-slate-800 text-white dark:bg-slate-800 dark:border-slate-700'
          }`}
        >
          <div className="shrink-0 mt-0.5">
            {t.type === 'error' && <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />}
            {t.type === 'success' && <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            {t.type === 'info' && <Info className="w-4 h-4 text-blue-400" />}
          </div>

          <div className="flex-1">
            <p className="font-medium">{t.message}</p>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action.onClick();
                  removeToast(t.id);
                }}
                className="mt-2 text-xs font-semibold underline hover:no-underline focus:outline-none"
              >
                {t.action.label}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => removeToast(t.id)}
            aria-label="Dismiss notification"
            className="shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
