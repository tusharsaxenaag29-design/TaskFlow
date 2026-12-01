import React, { useState } from 'react';
import { X, Sparkles, CheckSquare, Square, Loader2, ArrowRight } from 'lucide-react';
import { useAiStore } from '../store/aiStore.js';
import { useProjectStore } from '../store/projectStore.js';
import { toast } from '../store/toastStore.js';
import PriorityBadge from './PriorityBadge.jsx';

export default function BreakdownDialog({ onClose }) {
  const [goal, setGoal] = useState('');
  const { breakdown, breakdownItems, isLoading } = useAiStore();
  const { currentProject, bulkCreateTasks, deleteTask } = useProjectStore();

  const [items, setItems] = useState([]);
  const [selectedIndices, setSelectedIndices] = useState([]);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!goal.trim() || isLoading || !currentProject) return;

    try {
      const generated = await breakdown(currentProject.id, goal.trim());
      setItems(generated);
      // All pre-ticked by default
      setSelectedIndices(generated.map((_, i) => i));
      setHasGenerated(true);
    } catch (err) {
      toast.error('Unable to break down goal. Please try again.');
    }
  };

  const toggleItem = (idx) => {
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleTitleChange = (idx, newTitle) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, title: newTitle } : item))
    );
  };

  const handleAddSelectedToBoard = async () => {
    if (selectedIndices.length === 0 || !currentProject) return;

    setIsSaving(true);
    const chosenTasks = items.filter((_, idx) => selectedIndices.includes(idx));

    try {
      const created = await bulkCreateTasks(currentProject.id, {
        goalLabel: goal.trim().slice(0, 30),
        tasks: chosenTasks
      });

      // 10-second Undo toast action
      const createdIds = created.map((t) => t.id);
      toast.success(`${created.length} subtasks added to board`, {
        duration: 10000,
        action: {
          label: 'Undo',
          onClick: async () => {
            for (const id of createdIds) {
              try {
                await deleteTask(id);
              } catch (e) {
                // Ignore rollback errors
              }
            }
            toast.info('Goal breakdown tasks removed');
          }
        }
      });

      onClose();
    } catch (err) {
      toast.error('Failed to create subtasks on the board.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="breakdown-title"
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[85vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 id="breakdown-title" className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Break Down a Goal
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {!hasGenerated ? (
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label htmlFor="goal-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Enter your high-level goal or milestone *
                </label>
                <input
                  id="goal-input"
                  type="text"
                  required
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g. Launch landing page, Implement OAuth login"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                AI will propose 4 to 8 concrete subtasks with suggested priorities. You can review, untick, and edit them before adding.
              </div>

              <button
                type="submit"
                disabled={!goal.trim() || isLoading}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition flex items-center justify-center gap-2 shadow-sm"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing goal with Groq...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Subtasks</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-1 border-b border-slate-100 dark:border-slate-800">
                <span>
                  Goal: <strong className="text-slate-800 dark:text-slate-200">{goal}</strong>
                </span>
                <span>
                  {selectedIndices.length} of {items.length} selected
                </span>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {items.map((item, idx) => {
                  const isChecked = selectedIndices.includes(idx);
                  return (
                    <div
                      key={idx}
                      className={`flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                        isChecked
                          ? 'bg-white dark:bg-slate-800/80 border-slate-300 dark:border-slate-700'
                          : 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(idx)}
                        className="mt-0.5 text-indigo-600 dark:text-indigo-400 shrink-0"
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </button>

                      <div className="flex-1 space-y-1">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => handleTitleChange(idx, e.target.value)}
                          className="w-full text-xs font-semibold bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none text-slate-900 dark:text-slate-100"
                        />
                        {item.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <PriorityBadge priority={item.priority} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {hasGenerated && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <button
              type="button"
              onClick={() => setHasGenerated(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleAddSelectedToBoard}
              disabled={selectedIndices.length === 0 || isSaving}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition shadow-sm flex items-center gap-1.5"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5" />
              )}
              <span>Add to board</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
