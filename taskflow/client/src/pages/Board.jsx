import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DragDropContext } from '@hello-pangea/dnd';
import { Plus, Sparkles, FolderX } from 'lucide-react';
import { useProjectStore } from '../store/projectStore.js';
import { useBoardDnd } from '../hooks/useBoardDnd.js';
import Column from '../components/Column.jsx';
import FilterBar from '../components/FilterBar.jsx';
import QuickAddBar from '../components/QuickAddBar.jsx';
import TaskModal from '../components/TaskModal.jsx';
import DraftReviewDialog from '../components/DraftReviewDialog.jsx';
import BreakdownDialog from '../components/BreakdownDialog.jsx';
import Skeleton from '../components/Skeleton.jsx';

export default function Board() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentProject, fetchProject, isLoading, filters } = useProjectStore();
  const { onDragEnd } = useBoardDnd();

  const [selectedTask, setSelectedTask] = useState(null);
  const [createTaskColId, setCreateTaskColId] = useState(null);
  const [aiDraft, setAiDraft] = useState(null);
  const [aiWarnings, setAiWarnings] = useState([]);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [manualFallbackTitle, setManualFallbackTitle] = useState(null);

  useEffect(() => {
    if (id) {
      fetchProject(id).catch(() => {
        navigate('/projects');
      });
    }
  }, [id, fetchProject, navigate]);

  // Apply filters to tasks in memory
  const filteredColumns = useMemo(() => {
    if (!currentProject?.columns) return [];

    return currentProject.columns.map((col) => {
      const filteredTasks = col.tasks.filter((task) => {
        if (filters.search) {
          const q = filters.search.toLowerCase();
          const matchTitle = task.title.toLowerCase().includes(q);
          const matchDesc = task.description?.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc) return false;
        }

        if (filters.priority && task.priority !== filters.priority) {
          return false;
        }

        if (filters.assigneeId) {
          if (filters.assigneeId === 'unassigned') {
            if (task.assigneeId !== null) return false;
          } else {
            if (task.assigneeId !== parseInt(filters.assigneeId, 10)) return false;
          }
        }

        if (filters.label) {
          const hasLabel = task.labels?.some(
            (l) => l.label.name.toLowerCase() === filters.label.toLowerCase()
          );
          if (!hasLabel) return false;
        }

        return true;
      });

      return {
        ...col,
        tasks: filteredTasks
      };
    });
  }, [currentProject, filters]);

  const totalTasks = useMemo(
    () => filteredColumns.reduce((sum, col) => sum + col.tasks.length, 0),
    [filteredColumns]
  );

  if (isLoading && !currentProject) {
    return (
      <div className="p-5 space-y-5">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-96 bg-slate-100 dark:bg-slate-900 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="p-12 text-center">
        <FolderX className="w-10 h-10 text-slate-400 mx-auto mb-2" />
        <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">Project Not Found</h3>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden">
      {/* Board Top Toolbar */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-white truncate">
            {currentProject.name}
          </h2>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 font-medium tabular-nums shrink-0">
            {totalTasks} {totalTasks === 1 ? 'task' : 'tasks'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* AI Breakdown Button */}
          <button
            type="button"
            onClick={() => setShowBreakdown(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Break down a goal</span>
          </button>

          {/* New Task Button */}
          <button
            type="button"
            onClick={() => setCreateTaskColId(currentProject.columns[0]?.id)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* AI QuickAddBar & FilterBar Section */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/40 space-y-2 shrink-0">
        <QuickAddBar
          onDraftReady={(draft, warnings) => {
            setAiDraft(draft);
            setAiWarnings(warnings);
          }}
          onFallbackManual={(text) => {
            setManualFallbackTitle(text);
            setCreateTaskColId(currentProject.columns[0]?.id);
          }}
        />
        <FilterBar />
      </div>

      {/* Kanban DragDropContext Columns Area - Responsive Grid (No Horizontal Scroll) */}
      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-950">
        <DragDropContext onDragEnd={onDragEnd}>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 lg:h-full min-w-0"
            style={
              filteredColumns.length > 4
                ? { gridTemplateColumns: `repeat(${filteredColumns.length}, minmax(0, 1fr))` }
                : undefined
            }
          >
            {filteredColumns.map((col) => (
              <Column
                key={col.id}
                column={col}
                onSelectTask={(task) => setSelectedTask(task)}
                onAddTask={(colId) => setCreateTaskColId(colId)}
              />
            ))}
          </div>
        </DragDropContext>
      </div>

      {/* Edit Existing Task Modal */}
      {selectedTask && (
        <TaskModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
        />
      )}

      {/* Create New Task Modal */}
      {createTaskColId && (
        <TaskModal
          defaultColumnId={createTaskColId}
          initialDraft={manualFallbackTitle ? { title: manualFallbackTitle } : null}
          onClose={() => {
            setCreateTaskColId(null);
            setManualFallbackTitle(null);
          }}
        />
      )}

      {/* AI Draft Review Dialog */}
      {aiDraft && (
        <DraftReviewDialog
          draft={aiDraft}
          warnings={aiWarnings}
          onClose={() => {
            setAiDraft(null);
            setAiWarnings([]);
          }}
        />
      )}

      {/* AI Breakdown Dialog */}
      {showBreakdown && (
        <BreakdownDialog
          onClose={() => setShowBreakdown(false)}
        />
      )}
    </div>
  );
}
