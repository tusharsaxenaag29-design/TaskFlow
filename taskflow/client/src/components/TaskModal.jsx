import React, { useState, useEffect } from 'react';
import { X, Calendar, User, Tag, Sparkles, Trash2, Send } from 'lucide-react';
import { useProjectStore } from '../store/projectStore.js';
import { useAuthStore } from '../store/authStore.js';
import { useSuggestions } from '../hooks/useSuggestions.js';
import { formatInputDate, formatDate, getInitials } from '../utils/date.js';

export default function TaskModal({ task = null, defaultColumnId = null, initialDraft = null, onClose }) {
  const { currentProject, createTask, updateTask, deleteTask, addComment, deleteComment } =
    useProjectStore();
  const currentUser = useAuthStore((s) => s.user);

  const [title, setTitle] = useState(task?.title || initialDraft?.title || '');
  const [description, setDescription] = useState(task?.description || initialDraft?.description || '');
  const [priority, setPriority] = useState(task?.priority || initialDraft?.priority || 'MEDIUM');
  const [columnId, setColumnId] = useState(
    task?.columnId || defaultColumnId || currentProject?.columns?.[0]?.id || ''
  );
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId || initialDraft?.assigneeId || '');
  const [dueDate, setDueDate] = useState(
    task?.dueDate
      ? formatInputDate(task.dueDate)
      : initialDraft?.dueDate
      ? formatInputDate(initialDraft.dueDate)
      : ''
  );
  const [selectedLabelIds, setSelectedLabelIds] = useState(
    task?.labels?.map((l) => l.labelId) || []
  );

  // Comments state
  const [comments, setComments] = useState(task?.comments || []);
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Smart suggestions hook (4+ words, 1.5s debounce)
  const { suggestions, dismiss } = useSuggestions({
    projectId: currentProject?.id,
    title,
    description,
    enabled: !task // Only show suggestion chips for draft/new tasks
  });

  // Handle escape key to dismiss suggestion chips or close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (suggestions) {
          dismiss();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [suggestions, dismiss, onClose]);

  const columns = currentProject?.columns || [];
  const members = currentProject?.members || [];
  const labels = currentProject?.labels || [];

  const isOwner = currentProject?.members?.some(
    (m) => m.userId === currentUser?.id && m.role === 'OWNER'
  );
  const isCreator = task?.createdById === currentUser?.id;
  const canDelete = isOwner || isCreator;

  const toggleLabel = (labelId) => {
    setSelectedLabelIds((prev) =>
      prev.includes(labelId) ? prev.filter((id) => id !== labelId) : [...prev, labelId]
    );
  };

  const handleApplySuggestion = () => {
    if (!suggestions) return;
    if (suggestions.priority) {
      setPriority(suggestions.priority);
    }
    if (suggestions.labels && suggestions.labels.length > 0) {
      const matchedIds = labels
        .filter((l) => suggestions.labels.includes(l.name))
        .map((l) => l.id);
      setSelectedLabelIds((prev) => [...new Set([...prev, ...matchedIds])]);
    }
    dismiss();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !columnId) return;

    setIsSubmitting(true);
    const payload = {
      projectId: currentProject.id,
      title: title.trim(),
      description: description.trim() || null,
      priority,
      columnId: parseInt(columnId, 10),
      assigneeId: assigneeId ? parseInt(assigneeId, 10) : null,
      dueDate: dueDate || null,
      labelIds: selectedLabelIds
    };

    try {
      if (task) {
        await updateTask(task.id, payload);
      } else {
        await createTask(payload);
      }
      onClose();
    } catch (err) {
      console.error('Failed to save task:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;
    if (confirm('Are you sure you want to delete this task?')) {
      await deleteTask(task.id);
      onClose();
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !task) return;

    try {
      const newComment = await addComment(task.id, commentText.trim());
      setComments([newComment, ...comments]);
      setCommentText('');
    } catch (err) {
      console.error('Failed to add comment:', err);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      console.error('Failed to delete comment:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-task-title"
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              {task ? 'Edit Task' : 'New Task'}
            </span>
            {initialDraft && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                <Sparkles className="w-3 h-3" /> AI Draft
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <form id="task-form" onSubmit={handleSave} className="space-y-4">
            {/* Title */}
            <div>
              <label htmlFor="task-title-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Task Title *
              </label>
              <input
                id="task-title-input"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs to be done?"
                className={`w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  initialDraft?.title ? 'border-amber-400 dark:border-amber-500' : 'border-slate-300 dark:border-slate-700'
                }`}
              />

              {/* AI Smart Suggestion Chips */}
              {suggestions && (
                <div
                  title={suggestions.reason}
                  className="mt-2 flex items-center gap-2 p-2 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-xs animate-in fade-in"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-300">
                    Suggested: <strong className="font-semibold text-indigo-700 dark:text-indigo-300">{suggestions.priority}</strong>
                    {suggestions.labels?.length > 0 && ` · ${suggestions.labels.join(', ')}`}
                  </span>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleApplySuggestion}
                      className="px-2 py-0.5 rounded font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={dismiss}
                      aria-label="Dismiss suggestion"
                      className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="task-description-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Description
              </label>
              <textarea
                id="task-description-input"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add more details, requirements or acceptance criteria..."
                className={`w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  initialDraft?.description ? 'border-amber-400 dark:border-amber-500' : 'border-slate-300 dark:border-slate-700'
                }`}
              />
            </div>

            {/* Grid Attributes: Status Column, Priority, Assignee, Due Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Column Status */}
              <div>
                <label htmlFor="task-column-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Column Stage *
                </label>
                <select
                  id="task-column-select"
                  value={columnId}
                  onChange={(e) => setColumnId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority */}
              <div>
                <label htmlFor="task-priority-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Priority
                </label>
                <select
                  id="task-priority-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>

              {/* Assignee */}
              <div>
                <label htmlFor="task-assignee-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Assignee
                </label>
                <select
                  id="task-assignee-select"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.user.id} value={m.user.id}>
                      {m.user.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Due Date */}
              <div>
                <label htmlFor="task-due-date-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Due Date
                </label>
                <input
                  id="task-due-date-input"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Labels Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Labels
              </label>
              <div className="flex flex-wrap gap-1.5">
                {labels.map((lbl) => {
                  const isSelected = selectedLabelIds.includes(lbl.id);
                  return (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => toggleLabel(lbl.id)}
                      style={{
                        backgroundColor: isSelected ? lbl.color : `${lbl.color}18`,
                        color: isSelected ? '#ffffff' : lbl.color,
                        borderColor: lbl.color
                      }}
                      className="px-2.5 py-1 rounded-full text-xs font-medium border transition-all"
                    >
                      {lbl.name} {isSelected && '✓'}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {/* Comments Section (Only for existing task) */}
          {task && (
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4">
                Comments ({comments.length})
              </h4>

              {/* New Comment Input */}
              <form onSubmit={handleAddComment} className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="px-3 py-2 rounded-lg bg-indigo-600 text-white font-medium text-xs hover:bg-indigo-700 transition disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Comment Feed */}
              <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                {comments.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No comments yet.</p>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 text-xs"
                    >
                      <div
                        style={{ backgroundColor: comment.user?.avatarColor || '#6366f1' }}
                        className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-white text-[9px] shrink-0 mt-0.5"
                      >
                        {getInitials(comment.user?.name)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {comment.user?.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatDate(comment.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-300">{comment.text}</p>
                      </div>
                      {(comment.userId === currentUser?.id || isOwner) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(comment.id)}
                          aria-label="Delete comment"
                          className="text-slate-400 hover:text-red-500 p-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div>
            {task && canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Task</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="task-form"
              disabled={isSubmitting || !title.trim()}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition shadow-sm disabled:opacity-50"
            >
              {task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
