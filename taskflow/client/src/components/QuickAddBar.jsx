import React, { useState } from 'react';
import { Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { useAiStore } from '../store/aiStore.js';
import { useProjectStore } from '../store/projectStore.js';

export default function QuickAddBar({ onDraftReady, onFallbackManual }) {
  const [text, setText] = useState('');
  const { parseTask, isLoading } = useAiStore();
  const currentProject = useProjectStore((s) => s.currentProject);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || isLoading || !currentProject) return;

    const rawInput = text.trim();
    try {
      const res = await parseTask(currentProject.id, rawInput);
      setText('');
      onDraftReady(res.draft, res.warnings);
    } catch (err) {
      // Graceful fallback to manual creation with typed text as title
      onFallbackManual(rawInput);
      setText('');
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-500 flex items-center pointer-events-none">
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
        </div>

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isLoading}
          placeholder='Try AI Quick-Add: "Fix login bug, high priority, assign to Tushar, due Friday"'
          className="w-full pl-10 pr-28 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
        />

        <div className="absolute right-2 flex items-center gap-1.5">
          <button
            type="submit"
            disabled={!text.trim() || isLoading}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 transition shadow-xs"
          >
            <span>Add</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
      <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 px-1">
        Prompt is processed by Groq LLM · Nothing is saved until you review and confirm.
      </p>
    </div>
  );
}
