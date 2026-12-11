/**
 * Loads one event by id.
 *
 *   const { isLoading, event, error, retry, refresh } = useEvent(id);
 *
 * `retry` starts again from a loading state (after a failure). `refresh` quietly fetches
 * the latest version while the page keeps showing the current one, which is what the
 * booking form needs after someone else takes the seats.
 */
import { useCallback, useEffect, useState } from 'react';
import { eventsApi } from '../services/eventsApi';

export function useEvent(id) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ id: null });

  useEffect(() => {
    let cancelled = false;

    eventsApi.get(id).then(
      (event) => {
        if (!cancelled) setResult({ id, event });
      },
      (error) => {
        if (!cancelled) setResult({ id, error });
      }
    );

    // If the id changes (or the page closes) before the answer arrives, ignore the answer
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const refresh = useCallback(() => setAttempt((count) => count + 1), []);
  const retry = useCallback(() => {
    setResult({ id: null });
    setAttempt((count) => count + 1);
  }, []);

  const isCurrent = result.id === id;
  return {
    isLoading: !isCurrent,
    event: isCurrent ? result.event : undefined,
    error: isCurrent ? result.error : undefined,
    retry,
    refresh,
  };
}