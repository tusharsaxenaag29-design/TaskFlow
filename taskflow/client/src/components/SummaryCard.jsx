import React, { useState } from 'react';
import { Sparkles, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import { useAiStore } from '../store/aiStore.js';
import { toast } from '../store/toastStore.js';

export default function SummaryCard({ projectId }) {
  const { summary, getSummary, isLoading } = useAiStore();
  const [copied, setCopied] = useState(false);

  const handleGenerateSummary = async () => {
    if (!projectId) return;
    try {
      await getSummary(projectId);
    } catch (err) {
      // Toast already handled in aiStore
    }
  };

  const handleCopy = () => {
    if (!summary) return;
    const text = [
      `WEEKLY PROJECT SUMMARY`,
      `Headline: ${summary.headline}`,
      '',
      `COMPLETED (${summary.done?.length || 0}):`,
      summary.done?.map((d) => `- ${d.text}`).join('\n') || 'None',
      '',
      `IN PROGRESS (${summary.inProgress?.length || 0}):`,
      summary.inProgress?.map((i) => `- ${i.text}`).join('\n') || 'None',
      '',
      `OVERDUE (${summary.overdue?.length || 0}):`,
      summary.overdue?.map((o) => `- ${o.text}`).join('\n') || 'None',
      '',
      `RISKS & BLOCKERS:`,
      summary.risks?.map((r) => `- ${r.text}`).join('\n') || 'None',
      '',
      `NEXT STEPS:`,
      summary.nextSteps?.map((n) => `- ${n}`).join('\n') || 'None'
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Summary copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Weekly AI Status Summary
            </h3>
            <p className="text-[11px] text-slate-400">
              Summarizes completed work, active blockers, and mentor updates
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {summary && (
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy as text'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleGenerateSummary}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition shadow-sm"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{summary ? 'Refresh Summary' : 'Summarize this week'}</span>
          </button>
        </div>
      </div>

      {/* Summary Content */}
      {summary ? (
        <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 rounded-xl text-indigo-950 dark:text-indigo-200 font-medium leading-relaxed">
            "{summary.headline}"
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Done */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center justify-between">
                <span>Completed This Week</span>
                <span className="text-[10px] text-slate-400 font-mono">({summary.done?.length || 0})</span>
              </h4>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                {summary.done?.length > 0 ? (
                  summary.done.map((item, i) => <li key={i}>• {item.text}</li>)
                ) : (
                  <li className="text-slate-400 italic">No tasks completed in last 7 days.</li>
                )}
              </ul>
            </div>

            {/* In Progress */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center justify-between">
                <span>In Progress</span>
                <span className="text-[10px] text-slate-400 font-mono">({summary.inProgress?.length || 0})</span>
              </h4>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                {summary.inProgress?.length > 0 ? (
                  summary.inProgress.map((item, i) => <li key={i}>• {item.text}</li>)
                ) : (
                  <li className="text-slate-400 italic">No active tasks.</li>
                )}
              </ul>
            </div>

            {/* Overdue & Risks */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
              <h4 className="font-semibold text-amber-700 dark:text-amber-400 mb-2">
                Overdue & Risks
              </h4>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                {summary.overdue?.map((item, i) => (
                  <li key={`o-${i}`} className="text-red-600 dark:text-red-400">• Overdue: {item.text}</li>
                ))}
                {summary.risks?.map((item, i) => (
                  <li key={`r-${i}`}>• Risk: {item.text}</li>
                ))}
                {!summary.overdue?.length && !summary.risks?.length && (
                  <li className="text-slate-400 italic">No critical risks identified.</li>
                )}
              </ul>
            </div>

            {/* Next Steps */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                Recommended Next Steps
              </h4>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                {summary.nextSteps?.map((step, i) => (
                  <li key={i}>• {step}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6 text-center text-slate-400 text-xs">
          Click "Summarize this week" to synthesize project momentum, completed milestones, and upcoming risks with Groq.
        </div>
      )}
    </div>
  );
}
