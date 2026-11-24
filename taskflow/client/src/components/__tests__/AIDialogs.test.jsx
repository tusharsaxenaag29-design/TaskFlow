import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import QuickAddBar from '../QuickAddBar.jsx';
import DraftReviewDialog from '../DraftReviewDialog.jsx';
import BreakdownDialog from '../BreakdownDialog.jsx';
import { useAiStore } from '../../store/aiStore.js';
import { useProjectStore } from '../../store/projectStore.js';

describe('AI Dialog Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProjectStore.setState({
      currentProject: {
        id: 'proj-1',
        columns: [{ id: 'col-1', name: 'To Do' }],
        members: [{ userId: 'user-1', role: 'OWNER', user: { id: 'user-1', name: 'Demo User' } }],
        labels: []
      }
    });
  });

  describe('QuickAddBar', () => {
    it('renders input with Groq notice and triggers parseTask on submit', async () => {
      const mockDraftReady = vi.fn();
      const mockFallbackManual = vi.fn();
      const mockParseTask = vi.fn().mockResolvedValue({
        draft: { title: 'Fix auth bug', priority: 'HIGH' },
        warnings: []
      });

      useAiStore.setState({ parseTask: mockParseTask, isLoading: false });

      render(
        <QuickAddBar onDraftReady={mockDraftReady} onFallbackManual={mockFallbackManual} />
      );

      expect(screen.getByText(/Prompt is processed by Groq LLM/i)).toBeInTheDocument();

      const input = screen.getByPlaceholderText(/Try AI Quick-Add/i);
      fireEvent.change(input, { target: { value: 'Fix auth bug, high priority' } });

      const form = input.closest('form');
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockParseTask).toHaveBeenCalledWith('proj-1', 'Fix auth bug, high priority');
        expect(mockDraftReady).toHaveBeenCalledWith(
          { title: 'Fix auth bug', priority: 'HIGH' },
          []
        );
      });
    });

    it('falls back to manual form with typed text if AI service throws error', async () => {
      const mockDraftReady = vi.fn();
      const mockFallbackManual = vi.fn();
      const mockParseTask = vi.fn().mockRejectedValue(new Error('AI unavailable'));

      useAiStore.setState({ parseTask: mockParseTask, isLoading: false });

      render(
        <QuickAddBar onDraftReady={mockDraftReady} onFallbackManual={mockFallbackManual} />
      );

      const input = screen.getByPlaceholderText(/Try AI Quick-Add/i);
      fireEvent.change(input, { target: { value: 'Offline task title' } });

      const form = input.closest('form');
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockFallbackManual).toHaveBeenCalledWith('Offline task title');
      });
    });
  });

  describe('DraftReviewDialog', () => {
    it('renders task modal populated with draft and displays warnings if present', () => {
      const draft = {
        title: 'Review PR #42',
        description: 'Verify migrations',
        priority: 'URGENT'
      };
      const warnings = ['Unknown assignee "Sarah" - left unassigned.'];

      render(
        <DraftReviewDialog draft={draft} warnings={warnings} onClose={vi.fn()} />
      );

      expect(screen.getByText('Unknown assignee "Sarah" - left unassigned.')).toBeInTheDocument();
      // Draft title is pre-filled in the TaskModal title input (placeholder text does not apply, value is set)
      expect(screen.getByDisplayValue('Review PR #42')).toBeInTheDocument();
    });
  });

  describe('BreakdownDialog', () => {
    it('renders goal input and generate button, then shows subtask checklist after generation', async () => {
      const mockBreakdown = vi.fn().mockResolvedValue([
        { title: 'Subtask 1: Setup API', priority: 'HIGH', columnId: 'col-1' },
        { title: 'Subtask 2: Unit tests', priority: 'MEDIUM', columnId: 'col-1' }
      ]);

      useAiStore.setState({ breakdown: mockBreakdown, isLoading: false });

      render(<BreakdownDialog onClose={vi.fn()} />);

      // The input uses label "Enter your high-level goal or milestone *"
      const goalInput = screen.getByLabelText(/Enter your high-level goal or milestone/i);
      fireEvent.change(goalInput, { target: { value: 'Launch user onboarding' } });

      // Submit button text is "Generate Subtasks"
      const form = goalInput.closest('form');
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockBreakdown).toHaveBeenCalledWith('proj-1', 'Launch user onboarding');
        expect(screen.getByDisplayValue('Subtask 1: Setup API')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Subtask 2: Unit tests')).toBeInTheDocument();
      });
    });
  });
});
