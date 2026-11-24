import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import FilterBar from '../FilterBar.jsx';
import { useProjectStore } from '../../store/projectStore.js';

describe('FilterBar Component', () => {
  beforeEach(() => {
    useProjectStore.setState({
      filters: { search: '', priority: '', assigneeId: '', label: '', sortBy: 'position', order: 'asc' },
      currentProject: {
        id: 'proj-1',
        members: [
          { user: { id: 'user-1', name: 'Alice' } },
          { user: { id: 'user-2', name: 'Bob' } }
        ],
        labels: [
          { id: 'lbl-1', name: 'Frontend', color: '#6366f1' },
          { id: 'lbl-2', name: 'Backend', color: '#10b981' }
        ]
      }
    });
  });

  it('renders search input and dropdown selectors with proper labels', () => {
    render(<FilterBar />);
    expect(screen.getByPlaceholderText('Filter tasks...')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter by priority')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter by assignee')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter by label')).toBeInTheDocument();
  });

  it('updates search query when typed', () => {
    render(<FilterBar />);
    const searchInput = screen.getByPlaceholderText('Filter tasks...');
    fireEvent.change(searchInput, { target: { value: 'Refactor auth' } });
    expect(useProjectStore.getState().filters.search).toBe('Refactor auth');
  });

  it('updates priority filter when selection changes', () => {
    render(<FilterBar />);
    const prioritySelect = screen.getByLabelText('Filter by priority');
    fireEvent.change(prioritySelect, { target: { value: 'HIGH' } });
    expect(useProjectStore.getState().filters.priority).toBe('HIGH');
  });

  it('shows Reset button when filter is active and resets on click', () => {
    // Pre-set an active filter
    useProjectStore.setState({
      filters: { search: 'Bug', priority: '', assigneeId: '', label: '', sortBy: 'position', order: 'asc' }
    });
    render(<FilterBar />);
    // The button renders an X icon + "Reset" text span
    const resetBtn = screen.getByText('Reset');
    expect(resetBtn).toBeInTheDocument();
    fireEvent.click(resetBtn.closest('button'));
    expect(useProjectStore.getState().filters.search).toBe('');
    expect(useProjectStore.getState().filters.priority).toBe('');
  });
});
