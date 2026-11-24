import React, { useState } from 'react';
import { X, Sparkles, AlertTriangle } from 'lucide-react';
import TaskModal from './TaskModal.jsx';

export default function DraftReviewDialog({ draft, warnings = [], onClose }) {
  return (
    <div className="relative z-50">
      {/* If warnings exist (e.g. unassigned non-member), render warning banner inside or on top */}
      {warnings.length > 0 && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-lg w-full px-4 animate-in fade-in slide-in-from-top-2">
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2 shadow-lg">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              {warnings.map((w, idx) => (
                <p key={idx} className="font-medium">{w}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Render the full TaskModal pre-filled with the AI draft */}
      <TaskModal
        task={null}
        initialDraft={draft}
        onClose={onClose}
      />
    </div>
  );
}
