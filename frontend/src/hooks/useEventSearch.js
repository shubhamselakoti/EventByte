/**
 * Loads one page of events for the given search parameters and keeps track of
 * whether it is still loading, failed, or succeeded.
 *
 *   const { isLoading, events, pagination, error, retry } = useEventSearch(params);
 *
 * Results are remembered together with the request that produced them, so a stale
 * answer is never shown for a newer search and "loading" needs no extra state.
 */
import { useCallback, useEffect, useState } from 'react';
import { eventsApi } from '../services/eventsApi';

export function useEventSearch(params) {
  const paramsKey = JSON.stringify(params);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ requestKey: null });
  const requestKey = `${paramsKey}#${attempt}`;

  useEffect(() => {
    let cancelled = false;

    eventsApi.search(JSON.parse(paramsKey)).then(
      (data) => {
        if (!cancelled) setResult({ requestKey: `${paramsKey}#${attempt}`, data });
      },
      (error) => {
        if (!cancelled) setResult({ requestKey: `${paramsKey}#${attempt}`, error });
      }
    );

    // If the search changes (or the page closes) before the answer arrives, ignore the answer
    return () => {
      cancelled = true;
    };
  }, [paramsKey, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return {
    isLoading: result.requestKey !== requestKey,
    events: result.data?.events,
    pagination: result.data?.pagination,
    error: result.requestKey === requestKey ? result.error : undefined,
    retry,
  };
}