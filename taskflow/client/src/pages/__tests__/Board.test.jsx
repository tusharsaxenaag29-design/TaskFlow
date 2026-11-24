import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Board from '../Board.jsx';
import { useProjectStore } from '../../store/projectStore.js';
import { useAuthStore } from '../../store/authStore.js';

describe('Board Page', () => {
  const mockFetchProject = vi.fn().mockResolvedValue();

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: { id: 'user-1', name: 'Demo User' }
    });
    useProjectStore.setState({
      isLoading: false,
      currentProject: {
        id: 'proj-1',
        name: 'Alpha Platform',
        columns: [
          {
            id: 'col-1',
            name: 'To Do',
            tasks: [
              { id: 't-1', title: 'Setup database schema', priority: 'HIGH', columnId: 'col-1', position: 1000 }
            ]
          },
          {
            id: 'col-2',
            name: 'In Progress',
            tasks: [
              { id: 't-2', title: 'Build auth endpoints', priority: 'URGENT', columnId: 'col-2', position: 1000 }
            ]
          },
          {
            id: 'col-3',
            name: 'Code Review',
            tasks: []
          },
          {
            id: 'col-4',
            name: 'Done',
            tasks: []
          }
        ],
        members: [{ userId: 'user-1', role: 'OWNER', user: { id: 'user-1', name: 'Demo User' } }],
        labels: []
      },
      fetchProject: mockFetchProject,
      filters: { search: '', priority: '', assigneeId: '', label: '', sortBy: 'position', order: 'asc' }
    });
  });

  it('renders all Kanban columns and their task cards', () => {
    render(
      <MemoryRouter initialEntries={['/projects/proj-1/board']}>
        <Routes>
          <Route path="/projects/:id/board" element={<Board />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('To Do')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Code Review')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();

    expect(screen.getByText('Setup database schema')).toBeInTheDocument();
    expect(screen.getByText('Build auth endpoints')).toBeInTheDocument();
  });

  it('renders QuickAddBar and Break down goal button', () => {
    render(
      <MemoryRouter initialEntries={['/projects/proj-1/board']}>
        <Routes>
          <Route path="/projects/:id/board" element={<Board />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByPlaceholderText(/Try AI Quick-Add/i)).toBeInTheDocument();
    // Button text is "Break down a goal" (case-insensitive)
    expect(screen.getByRole('button', { name: /break down a goal/i })).toBeInTheDocument();
  });
});
