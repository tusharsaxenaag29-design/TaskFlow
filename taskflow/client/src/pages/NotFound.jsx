import React from 'react';
import { Link } from 'react-router-dom';
import { Layout, ArrowLeft, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col justify-between p-4 bg-slate-50 dark:bg-slate-950">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Layout className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <span className="text-4xl font-extrabold text-indigo-600 dark:text-indigo-400 tracking-tight">
              404
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Page Not Found
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
              The page you are looking for doesn't exist, has been removed, or requires authentication.
            </p>
          </div>

          <div className="pt-2">
            <Link
              to="/projects"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl font-semibold text-xs text-white bg-indigo-600 hover:bg-indigo-700 transition shadow-sm"
            >
              <Home className="w-4 h-4" />
              <span>Return to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>

      <footer className="text-center py-3 text-xs text-slate-400 dark:text-slate-600">
        &copy; {new Date().getFullYear()} TaskFlow. All rights reserved.
      </footer>
    </div>
  );
}
