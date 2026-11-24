import { create } from 'zustand';
import api from '../services/api.js';
import { toast } from './toastStore.js';

export const useProjectStore = create((set, get) => ({
  projects: [],
  currentProject: null,
  filters: {
    search: '',
    priority: '',
    assigneeId: '',
    label: ''
  },
  isLoading: false,

  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters }
    }));
  },

  resetFilters: () => {
    set({
      filters: { search: '', priority: '', assigneeId: '', label: '' }
    });
  },

  fetchProjects: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get('/projects');
      set({ projects: res.data, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      toast.error('Failed to load projects');
    }
  },

  createProject: async (data) => {
    const res = await api.post('/projects', data);
    set((state) => ({
      projects: [res.data, ...state.projects]
    }));
    toast.success('Project created successfully');
    return res.data;
  },

  fetchProject: async (projectId) => {
    set({ isLoading: true });
    try {
      const res = await api.get(`/projects/${projectId}`);
      set({ currentProject: res.data, isLoading: false });
      return res.data;
    } catch (err) {
      set({ isLoading: false });
      toast.error('Failed to load project details');
      throw err;
    }
  },

  updateProject: async (projectId, data) => {
    const res = await api.patch(`/projects/${projectId}`, data);
    set((state) => ({
      currentProject: state.currentProject ? { ...state.currentProject, ...res.data } : null,
      projects: state.projects.map((p) => (p.id === projectId ? { ...p, ...res.data } : p))
    }));
    toast.success('Project updated');
    return res.data;
  },

  deleteProject: async (projectId) => {
    await api.delete(`/projects/${projectId}`);
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== projectId),
      currentProject: state.currentProject?.id === projectId ? null : state.currentProject
    }));
    toast.success('Project deleted');
  },

  addMember: async (projectId, email) => {
    const res = await api.post(`/projects/${projectId}/members`, { email });
    set((state) => {
      if (!state.currentProject) return {};
      return {
        currentProject: {
          ...state.currentProject,
          members: [...state.currentProject.members, res.data]
        }
      };
    });
    toast.success('Member added successfully');
    return res.data;
  },

  removeMember: async (projectId, userId) => {
    await api.delete(`/projects/${projectId}/members/${userId}`);
    set((state) => {
      if (!state.currentProject) return {};
      // Unassign their tasks locally
      const updatedCols = state.currentProject.columns.map((col) => ({
        ...col,
        tasks: col.tasks.map((t) => (t.assigneeId === userId ? { ...t, assigneeId: null, assignee: null } : t))
      }));

      return {
        currentProject: {
          ...state.currentProject,
          members: state.currentProject.members.filter((m) => m.userId !== userId),
          columns: updatedCols
        }
      };
    });
    toast.success('Member removed');
  },

  addColumn: async (projectId, name) => {
    const res = await api.post(`/projects/${projectId}/columns`, { name });
    set((state) => {
      if (!state.currentProject) return {};
      return {
        currentProject: {
          ...state.currentProject,
          columns: [...state.currentProject.columns, { ...res.data, tasks: [] }]
        }
      };
    });
    toast.success('Column added');
    return res.data;
  },

  updateColumn: async (columnId, data) => {
    const res = await api.patch(`/columns/${columnId}`, data);
    set((state) => {
      if (!state.currentProject) return {};
      return {
        currentProject: {
          ...state.currentProject,
          columns: state.currentProject.columns.map((c) =>
            c.id === columnId ? { ...c, ...res.data } : c
          )
        }
      };
    });
    toast.success('Column updated');
  },

  deleteColumn: async (columnId) => {
    await api.delete(`/columns/${columnId}`);
    set((state) => {
      if (!state.currentProject) return {};
      return {
        currentProject: {
          ...state.currentProject,
          columns: state.currentProject.columns.filter((c) => c.id !== columnId)
        }
      };
    });
    toast.success('Column deleted');
  },

  createTask: async (taskData) => {
    const res = await api.post(`/projects/${taskData.projectId}/tasks`, taskData);
    set((state) => {
      if (!state.currentProject) return {};
      return {
        currentProject: {
          ...state.currentProject,
          columns: state.currentProject.columns.map((c) =>
            c.id === res.data.columnId
              ? { ...c, tasks: [...c.tasks, res.data] }
              : c
          )
        }
      };
    });
    toast.success('Task created');
    return res.data;
  },

  bulkCreateTasks: async (projectId, bulkData) => {
    const res = await api.post(`/projects/${projectId}/tasks/bulk`, bulkData);
    // Reload full project to refresh labels and column lists
    await get().fetchProject(projectId);
    toast.success(`${res.data.length} tasks added to board`);
    return res.data;
  },

  updateTask: async (taskId, updateData) => {
    const res = await api.patch(`/tasks/${taskId}`, updateData);
    set((state) => {
      if (!state.currentProject) return {};
      return {
        currentProject: {
          ...state.currentProject,
          columns: state.currentProject.columns.map((col) => ({
            ...col,
            tasks: col.tasks.map((t) => (t.id === taskId ? res.data : t))
          }))
        }
      };
    });
    toast.success('Task updated');
    return res.data;
  },

  deleteTask: async (taskId) => {
    await api.delete(`/tasks/${taskId}`);
    set((state) => {
      if (!state.currentProject) return {};
      return {
        currentProject: {
          ...state.currentProject,
          columns: state.currentProject.columns.map((col) => ({
            ...col,
            tasks: col.tasks.filter((t) => t.id !== taskId)
          }))
        }
      };
    });
    toast.success('Task deleted');
  },

  addComment: async (taskId, text) => {
    const res = await api.post(`/tasks/${taskId}/comments`, { text });
    return res.data;
  },

  deleteComment: async (commentId) => {
    await api.delete(`/comments/${commentId}`);
  },

  // OPTIMISTIC MOVE WITH ROLLBACK
  moveTaskOptimistic: async (taskId, sourceColId, destColId, sourceIndex, destIndex) => {
    const state = get();
    if (!state.currentProject) return;

    // Save previous snapshot for rollback
    const previousColumns = JSON.parse(JSON.stringify(state.currentProject.columns));

    // Clone columns and tasks
    const newColumns = state.currentProject.columns.map((col) => ({
      ...col,
      tasks: [...col.tasks]
    }));

    const sourceCol = newColumns.find((c) => c.id === sourceColId);
    const destCol = newColumns.find((c) => c.id === destColId);

    if (!sourceCol || !destCol) return;

    const [movedTask] = sourceCol.tasks.splice(sourceIndex, 1);
    if (!movedTask) return;

    movedTask.columnId = destColId;
    destCol.tasks.splice(destIndex, 0, movedTask);

    // Re-index positions
    sourceCol.tasks.forEach((t, idx) => {
      t.position = idx;
    });
    destCol.tasks.forEach((t, idx) => {
      t.position = idx;
    });

    // Update screen instantly
    set((s) => ({
      currentProject: {
        ...s.currentProject,
        columns: newColumns
      }
    }));

    // Server call
    try {
      await api.patch(`/tasks/${taskId}/move`, {
        columnId: destColId,
        position: destIndex
      });
    } catch (err) {
      // Rollback to previous state and explain why
      console.error('Failed to persist task move:', err);
      set((s) => ({
        currentProject: {
          ...s.currentProject,
          columns: previousColumns
        }
      }));
      toast.error('Failed to move task. Reverting to original position.');
    }
  }
}));
