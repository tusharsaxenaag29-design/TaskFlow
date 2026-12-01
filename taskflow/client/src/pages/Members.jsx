import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Users, UserPlus, Trash2, ShieldCheck, User as UserIcon, AlertCircle } from 'lucide-react';
import { useProjectStore } from '../store/projectStore.js';
import { useAuthStore } from '../store/authStore.js';
import { toast } from '../store/toastStore.js';
import { getInitials } from '../utils/date.js';

export default function Members() {
  const { id } = useParams();
  const { currentProject, addMember, removeMember } = useProjectStore();
  const currentUser = useAuthStore((s) => s.user);

  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isOwner = currentProject?.members?.some(
    (m) => m.userId === currentUser?.id && m.role === 'OWNER'
  );

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!email.trim() || !currentProject) return;

    setError(null);
    setSubmitting(true);
    try {
      await addMember(currentProject.id, email.trim());
      setEmail('');
    } catch (err) {
      setError(err.response?.data?.details?.[0] || 'Failed to add member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (userId, userName) => {
    if (confirm(`Remove ${userName} from the project? Their tasks will be unassigned.`)) {
      try {
        await removeMember(currentProject.id, userId);
      } catch (err) {
        toast.error('Failed to remove member.');
      }
    }
  };

  if (!isOwner) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center space-y-3">
        <div className="p-3 bg-amber-50 dark:bg-amber-950/50 rounded-full text-amber-600 w-12 h-12 mx-auto flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Project Members</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Member invitations and team management are reserved for the project Owner.
        </p>
      </div>
    );
  }

  const members = currentProject?.members || [];

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Team Members
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Manage access, roles, and collaboration permissions for this project
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/50 rounded-xl flex items-center gap-2.5 text-xs text-red-700 dark:text-red-300 animate-in fade-in"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Add Member Form */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">
          Add New Member
        </h3>

        <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@taskflow.com"
            className="flex-1 px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <button
            type="submit"
            disabled={submitting || !email.trim()}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition shadow-sm flex items-center justify-center gap-1.5 shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Member</span>
          </button>
        </form>

        <p className="mt-2 text-[11px] text-slate-400">
          Users must be registered on TaskFlow before they can be added to a project.
        </p>
      </div>

      {/* Members Roster */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 shadow-xs overflow-hidden">
        {members.map((m) => {
          const isCurrent = m.userId === currentUser?.id;
          const isItemOwner = m.role === 'OWNER';

          return (
            <div key={m.id} className="p-4 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: m.user?.avatarColor || '#6366f1' }}
                  className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-xs shadow-xs"
                >
                  {getInitials(m.user?.name)}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {m.user?.name}
                    </span>
                    {isCurrent && (
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                        (You)
                      </span>
                    )}
                  </div>
                  <span className="text-slate-400">{m.user?.email}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isItemOwner
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {isItemOwner && <ShieldCheck className="w-3 h-3" />}
                  {m.role}
                </span>

                {!isItemOwner && !isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRemove(m.userId, m.user?.name)}
                    aria-label={`Remove ${m.user?.name}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
