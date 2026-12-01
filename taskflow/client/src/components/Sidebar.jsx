import React, { useState } from 'react';
import { NavLink, useParams, Link } from 'react-router-dom';
import { Kanban, BarChart3, History, Users, Plus, FolderKanban, X } from 'lucide-react';
import { useProjectStore } from '../store/projectStore.js';
import { useAuthStore } from '../store/authStore.js';

export default function Sidebar({ isOpen, onClose, onOpenNewProjectModal }) {
  const { projects, currentProject } = useProjectStore();
  const user = useAuthStore((s) => s.user);

  const isOwner = currentProject?.members?.some(
    (m) => m.userId === user?.id && m.role === 'OWNER'
  );

  const projectId = currentProject?.id;

  const navLinks = [
    {
      to: `/projects/${projectId}`,
      label: 'Board',
      icon: Kanban,
      end: true
    },
    {
      to: `/projects/${projectId}/dashboard`,
      label: 'Dashboard',
      icon: BarChart3
    },
    {
      to: `/projects/${projectId}/activity`,
      label: 'Activity',
      icon: History
    },
    ...(isOwner
      ? [
          {
            to: `/projects/${projectId}/members`,
            label: 'Members',
            icon: Users
          }
        ]
      : [])
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:static inset-y-0 top-14 md:top-0 left-0 z-40 w-60 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 flex flex-col transition-transform duration-200 ease-in-out md:translate-x-0 h-[calc(100vh-3.5rem)] md:h-full ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile Close Button */}
        <div className="flex items-center justify-between p-3 border-b border-slate-200 dark:border-slate-800 md:hidden">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Navigation</span>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Project Links Section (if a project is selected) */}
        {projectId ? (
          <div className="p-3 border-b border-slate-100 dark:border-slate-900">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 py-1">
              Project Views
            </div>
            <nav className="space-y-1 mt-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                        isActive
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-900'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        ) : null}

        {/* All Projects Switcher */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="flex items-center justify-between px-3 py-1 mb-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              My Projects ({projects.length})
            </span>
            <button
              type="button"
              onClick={onOpenNewProjectModal}
              title="Create new project"
              className="p-1 text-slate-400 hover:text-indigo-600 rounded"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1">
            {projects.map((p) => {
              const isActive = p.id === projectId;
              return (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  onClick={onClose}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition truncate ${
                    isActive
                      ? 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  <FolderKanban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{p.name}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Footer: All Projects Hub Button */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-900">
          <Link
            to="/projects"
            onClick={onClose}
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition"
          >
            <FolderKanban className="w-4 h-4 text-indigo-500" />
            <span>All Projects Hub</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
