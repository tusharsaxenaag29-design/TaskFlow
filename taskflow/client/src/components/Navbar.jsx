import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, Menu, Layout, User as UserIcon, LogOut, ChevronDown, ChevronRight } from 'lucide-react';
import { useAuthStore } from '../store/authStore.js';
import { useThemeStore } from '../store/themeStore.js';
import { useProjectStore } from '../store/projectStore.js';
import { getInitials } from '../utils/date.js';

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { currentProject } = useProjectStore();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-14 shrink-0 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md z-40 px-4 sm:px-5 flex items-center justify-between gap-3">
      {/* Left: Mobile hamburger & Logo & Current Project */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
          className="md:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/projects" className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white tracking-tight shrink-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm">
            <Layout className="w-3.5 h-3.5" />
          </div>
          <span className="text-[15px] font-bold tracking-tight hidden sm:inline-block">TaskFlow</span>
        </Link>

        {currentProject && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 min-w-0">
            <ChevronRight className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
            <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[150px] sm:max-w-[260px]">
              {currentProject.name}
            </span>
          </div>
        )}
      </div>

      {/* Right: Theme Toggle & User Avatar Menu */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Dark / Light Mode Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="User account menu"
            className="flex items-center gap-2 py-1 pl-1 pr-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800/80 transition border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
          >
            <div
              style={{ backgroundColor: user?.avatarColor || '#6366f1' }}
              className="w-7 h-7 rounded-full flex items-center justify-center font-semibold text-white text-[11px] ring-2 ring-white dark:ring-slate-950"
            >
              {getInitials(user?.name)}
            </div>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 hidden md:inline-block max-w-[120px] truncate">
              {user?.name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {showUserMenu && (
            <div
              onClick={() => setShowUserMenu(false)}
              className="absolute right-0 top-10 w-52 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 animate-in fade-in"
            >
              <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{user?.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
              </div>

              <Link
                to="/profile"
                className="flex items-center gap-2 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <UserIcon className="w-4 h-4 text-slate-400" />
                Profile Settings
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
