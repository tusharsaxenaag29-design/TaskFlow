import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore.js';
import { useProjectStore } from './store/projectStore.js';
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import Toast from './components/Toast.jsx';
import Skeleton from './components/Skeleton.jsx';
import AnimatedBackground from './components/AnimatedBackground.jsx';

import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Projects from './pages/Projects.jsx';
import Board from './pages/Board.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Activity from './pages/Activity.jsx';
import Members from './pages/Members.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';

// Protected Route Guard
function ProtectedLayout() {
  const { isAuthenticated, isLoading } = useAuthStore();
  const { fetchProjects } = useProjectStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      fetchProjects();
    }
  }, [isAuthenticated, fetchProjects]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="space-y-3 w-64 p-4 text-center">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Loading TaskFlow...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="relative h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <AnimatedBackground variant="app" />
      <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
      <div className="relative z-10 flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpenNewProjectModal={() => {
            setSidebarOpen(false);
            navigate('/projects');
          }}
        />
        <main className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden">
          <Routes>
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<Board />} />
            <Route path="/projects/:id/dashboard" element={<Dashboard />} />
            <Route path="/projects/:id/activity" element={<Activity />} />
            <Route path="/projects/:id/members" element={<Members />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { checkAuth, isAuthenticated, isLoading } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={!isLoading && isAuthenticated ? <Navigate to="/projects" replace /> : <Login />}
        />
        <Route
          path="/signup"
          element={!isLoading && isAuthenticated ? <Navigate to="/projects" replace /> : <Signup />}
        />
        <Route path="/*" element={<ProtectedLayout />} />
      </Routes>
      <Toast />
    </>
  );
}
