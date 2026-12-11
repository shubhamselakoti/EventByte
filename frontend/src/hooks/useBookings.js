/**
 * Loads the logged-in user's bookings.
 *
 *   const { isLoading, bookings, error, retry } = useBookings();
 */
import { useCallback, useEffect, useState } from 'react';
import { bookingsApi } from '../services/bookingsApi';

export function useBookings() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ attempt: null });

  useEffect(() => {
    let cancelled = false;

    bookingsApi.listMine().then(
      (bookings) => {
        if (!cancelled) setResult({ attempt, bookings });
      },
      (error) => {
        if (!cancelled) setResult({ attempt, error });
      }
    );

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  const isCurrent = result.attempt === attempt;
  return {
    isLoading: !isCurrent,
    bookings: isCurrent ? result.bookings : undefined,
    error: isCurrent ? result.error : undefined,
    retry,
  };
}