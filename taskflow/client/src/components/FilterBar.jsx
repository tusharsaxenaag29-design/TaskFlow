import React from 'react';
import { Search, X, Filter } from 'lucide-react';
import { useProjectStore } from '../store/projectStore.js';

export default function FilterBar() {
  const { filters, setFilters, resetFilters, currentProject } = useProjectStore();

  const members = currentProject?.members || [];
  const labels = currentProject?.labels || [];

  const hasActiveFilters =
    Boolean(filters.search) ||
    Boolean(filters.priority) ||
    Boolean(filters.assigneeId) ||
    Boolean(filters.label);

  return (
    <div className="flex flex-wrap items-center gap-2 py-0.5 text-sm min-w-0">
      {/* Search Bar */}
      <div className="relative min-w-[160px] flex-1 max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => setFilters({ search: e.target.value })}
          placeholder="Filter tasks..."
          className="w-full h-8 pl-8 pr-7 text-xs rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/70"
        />
        {filters.search && (
          <button
            type="button"
            onClick={() => setFilters({ search: '' })}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Priority Dropdown Filter */}
      <select
        value={filters.priority}
        onChange={(e) => setFilters({ priority: e.target.value })}
        aria-label="Filter by priority"
        className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">All Priorities</option>
        <option value="LOW">Low</option>
        <option value="MEDIUM">Medium</option>
        <option value="HIGH">High</option>
        <option value="URGENT">Urgent</option>
      </select>

      {/* Assignee Dropdown Filter */}
      <select
        value={filters.assigneeId}
        onChange={(e) => setFilters({ assigneeId: e.target.value })}
        aria-label="Filter by assignee"
        className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">All Assignees</option>
        <option value="unassigned">Unassigned</option>
        {members.map((m) => (
          <option key={m.user.id} value={m.user.id}>
            {m.user.name}
          </option>
        ))}
      </select>

      {/* Label Dropdown Filter */}
      <select
        value={filters.label}
        onChange={(e) => setFilters({ label: e.target.value })}
        aria-label="Filter by label"
        className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">All Labels</option>
        {labels.map((lbl) => (
          <option key={lbl.id} value={lbl.name}>
            {lbl.name}
          </option>
        ))}
      </select>

      {/* Clear All Filters Button */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
        >
          <X className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
}
