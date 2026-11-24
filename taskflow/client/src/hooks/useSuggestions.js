import { useState, useEffect, useRef } from 'react';
import { useAiStore } from '../store/aiStore.js';

export function useSuggestions({ projectId, title, description, enabled = true }) {
  const { suggest, suggestions, resetSuggestions } = useAiStore();
  const [isDismissed, setIsDismissed] = useState(false);
  const lastQueriedTitleRef = useRef('');

  const wordCount = title ? title.trim().split(/\s+/).filter(Boolean).length : 0;

  useEffect(() => {
    setIsDismissed(false);
  }, [title]);

  useEffect(() => {
    if (!enabled || !projectId || wordCount < 4) {
      return;
    }

    // Only query again if the title changed substantially (e.g. 5+ chars difference)
    const cleaned = title.trim();
    if (Math.abs(cleaned.length - lastQueriedTitleRef.current.length) < 4 && lastQueriedTitleRef.current !== '') {
      return;
    }

    const timer = setTimeout(async () => {
      lastQueriedTitleRef.current = cleaned;
      await suggest(projectId, cleaned, description);
    }, 1500);

    return () => clearTimeout(timer);
  }, [title, description, projectId, wordCount, enabled, suggest]);

  return {
    suggestions: isDismissed ? null : suggestions,
    dismiss: () => setIsDismissed(true),
    reset: resetSuggestions
  };
}
