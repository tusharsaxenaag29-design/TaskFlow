import React, { useState } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Calendar, MoreVertical, MessageSquare } from 'lucide-react';
import PriorityBadge from './PriorityBadge.jsx';
import { formatDate, isOverdue, getInitials } from '../utils/date.js';
import { useProjectStore } from '../store/projectStore.js';

export default function TaskCard({ task, index, onSelectTask }) {
  const [showMoveMenu, setShowMoveMenu] = useState(false);
  const currentProject = useProjectStore((s) => s.currentProject);
  const moveTaskOptimistic = useProjectStore((s) => s.moveTaskOptimistic);

  const columns = currentProject?.columns || [];
  const overdue = task.dueDate ? isOverdue(task.dueDate) : false;

  const handleMoveTo = (targetColId) => {
    setShowMoveMenu(false);
    const targetCol = columns.find((c) => c.id === targetColId);
    if (!targetCol) return;
    moveTaskOptimistic(task.id, task.columnId, targetColId, index, targetCol.tasks.length);
  };

  return (
    <Draggable draggableId={`task-${task.id}`} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onSelectTask(task)}
          className={`group relative bg-white dark:bg-slate-900 p-3 rounded-xl border text-left cursor-pointer transition-all duration-150 min-w-0 ${
            snapshot.isDragging
              ? 'shadow-2xl border-indigo-500 scale-[1.02] z-30'
              : 'border-slate-200/90 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700/70 hover:shadow-md'
          }`}
        >
          {/* Card header: Labels & "Move to..." menu */}
          <div className="flex items-center justify-between gap-1 mb-2">
            <div className="flex flex-wrap gap-1.5 items-center">
              <PriorityBadge priority={task.priority} />
              {task.labels?.map(({ label }) => (
                <span
                  key={label.id}
                  style={{
                    backgroundColor: `${label.color}18`,
                    color: label.color,
                    borderColor: `${label.color}35`
                  }}
                  className="px-1.5 py-0.5 rounded text-[11px] font-medium border"
                >
                  {label.name}
                </span>
              ))}
            </div>

            {/* Keyboard Accessible "Move to..." Dropdown Menu */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setShowMoveMenu(!showMoveMenu)}
                aria-label={`Move task ${task.title}`}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-opacity"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {showMoveMenu && (
                <div className="absolute right-0 top-6 z-40 w-44 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-1 text-xs">
                  <div className="px-3 py-1 font-semibold text-slate-400 uppercase text-[10px] tracking-wider">
                    Move to column
                  </div>
                  {columns.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      disabled={col.id === task.columnId}
                      onClick={() => handleMoveTo(col.id)}
                      className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 ${
                        col.id === task.columnId
                          ? 'text-slate-400 dark:text-slate-500 font-semibold cursor-default'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span>{col.name}</span>
                      {col.id === task.columnId && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Task Title */}
          <h4 className="text-[13px] font-medium text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug break-words">
            {task.title}
          </h4>

          {/* Card Footer: Due Date, Comments, Assignee */}
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-3">
              {task.dueDate && (
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    overdue
                      ? 'text-red-600 dark:text-red-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Calendar className="w-3 h-3" />
                  {formatDate(task.dueDate)}
                </span>
              )}

              {task.comments?.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" />
                  {task.comments.length}
                </span>
              )}
            </div>

            {/* Assignee Avatar Circle */}
            {task.assignee ? (
              <div
                title={task.assignee.name}
                style={{ backgroundColor: task.assignee.avatarColor || '#6366f1' }}
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-sm"
              >
                {getInitials(task.assignee.name)}
              </div>
            ) : (
              <span className="text-[11px] text-slate-400 italic">Unassigned</span>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}
