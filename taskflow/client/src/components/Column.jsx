import React, { useState } from 'react';
import { Droppable } from '@hello-pangea/dnd';
import { Plus, MoreHorizontal, Trash2 } from 'lucide-react';
import TaskCard from './TaskCard.jsx';
import { useProjectStore } from '../store/projectStore.js';
import { useAuthStore } from '../store/authStore.js';

export default function Column({ column, onSelectTask, onAddTask }) {
  const [showColMenu, setShowColMenu] = useState(false);
  const currentProject = useProjectStore((s) => s.currentProject);
  const deleteColumn = useProjectStore((s) => s.deleteColumn);
  const updateColumn = useProjectStore((s) => s.updateColumn);
  const user = useAuthStore((s) => s.user);

  const isOwner = currentProject?.members?.some(
    (m) => m.userId === user?.id && m.role === 'OWNER'
  );

  const handleDelete = () => {
    setShowColMenu(false);
    if (column.tasks.length > 0) {
      alert('Cannot delete a column that contains tasks. Please move or delete tasks first.');
      return;
    }
    deleteColumn(column.id);
  };

  const getStatusDotClass = (name = '') => {
    const n = name.toLowerCase();
    if (n.includes('done') || n.includes('complete')) return 'bg-emerald-500';
    if (n.includes('progress') || n.includes('review')) return 'bg-indigo-500';
    if (n.includes('todo') || n.includes('to do')) return 'bg-sky-500';
    return 'bg-slate-400';
  };

  return (
    <div className="w-full min-w-0 flex flex-col bg-slate-100/80 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800/80 lg:h-full lg:min-h-0 max-h-[70vh] lg:max-h-full">
      {/* Column Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-200/70 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotClass(column.name)}`} />
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200 truncate">
            {column.name}
          </h3>
          <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
            {column.tasks.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            aria-label={`Add task to ${column.name}`}
            className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
          >
            <Plus className="w-4 h-4" />
          </button>

          {isOwner && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowColMenu(!showColMenu)}
                aria-label={`Options for column ${column.name}`}
                className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {showColMenu && (
                <div className="absolute right-0 top-7 z-30 w-36 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-1 text-xs">
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="w-full text-left px-3 py-1.5 flex items-center gap-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Column
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Droppable Task List */}
      <Droppable droppableId={`col-${column.id}`}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 overflow-y-auto p-2.5 space-y-2.5 transition-colors ${
              snapshot.isDraggingOver ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
            }`}
          >
            {column.tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                onSelectTask={onSelectTask}
              />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      {/* Add Task Quick Trigger */}
      <div className="p-2 border-t border-slate-200/50 dark:border-slate-800/50">
        <button
          type="button"
          onClick={() => onAddTask(column.id)}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/70 dark:hover:bg-slate-800 transition shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Task</span>
        </button>
      </div>
    </div>
  );
}
