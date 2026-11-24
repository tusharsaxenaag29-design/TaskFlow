import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import TaskModal from '../TaskModal.jsx';
import { useProjectStore } from '../../store/projectStore.js';
import { useAuthStore } from '../../store/authStore.js';

describe('TaskModal Component', () => {
  const mockOnClose = vi.fn();
  const mockCreateTask = vi.fn().mockResolvedValue({ id: 'task-new' });
  const mockUpdateTask = vi.fn().mockResolvedValue({ id: 'task-1' });

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: { id: 'user-1', name: 'Demo User', email: 'demo@taskflow.com' }
    });
    useProjectStore.setState({
      currentProject: {
        id: 'proj-1',
        columns: [
          { id: 1, name: 'To Do' },
          { id: 2, name: 'In Progress' }
        ],
        members: [
          { userId: 'user-1', role: 'OWNER', user: { id: 'user-1', name: 'Demo User' } }
        ],
        labels: [
          { id: 'lbl-1', name: 'Bug', color: '#ef4444' }
        ]
      },
      createTask: mockCreateTask,
      updateTask: mockUpdateTask
    });
  });

  it('renders modal with new task form and Create Task button', () => {
    render(<TaskModal onClose={mockOnClose} defaultColumnId={1} />);
    expect(screen.getByRole('button', { name: /create task/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /close dialog/i })).toBeInTheDocument();
    expect(screen.getByText('New Task')).toBeInTheDocument();
  });

  it('allows user to enter task title and submits new task', async () => {
    render(<TaskModal onClose={mockOnClose} defaultColumnId={1} />);
    const titleInput = screen.getByPlaceholderText('What needs to be done?');
    fireEvent.change(titleInput, { target: { value: 'Fix navigation regression' } });

    const createBtn = screen.getByRole('button', { name: /create task/i });
    fireEvent.click(createBtn);

    await waitFor(() => {
      // createTask is called with payload object (no separate projectId arg)
      expect(mockCreateTask).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Fix navigation regression',
          priority: 'MEDIUM',
          projectId: 'proj-1'
        })
      );
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('renders existing task in edit mode with populated title and comments section', () => {
    const existingTask = {
      id: 'task-1',
      title: 'Setup PostgreSQL database',
      description: 'Configure pool and schema',
      priority: 'HIGH',
      columnId: 1,
      createdById: 'user-1',
      comments: [
        { id: 'c-1', text: 'Almost finished', createdAt: new Date().toISOString(), user: { id: 'user-1', name: 'Demo User' } }
      ]
    };

    render(<TaskModal task={existingTask} onClose={mockOnClose} />);
    expect(screen.getByDisplayValue('Setup PostgreSQL database')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Configure pool and schema')).toBeInTheDocument();
    expect(screen.getByText(/Comments \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('Almost finished')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
  });
});
