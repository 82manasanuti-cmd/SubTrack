
'use client';

import { useState, useEffect } from 'react';

/**
 * A hook to safely use the current date in a component, avoiding hydration mismatches.
 * It returns `null` on the server and the initial client render, and then updates
 * to the current date on the client after hydration.
 *
 * @param initialDate The initial date to use. Defaults to a new Date object.
 * @returns The current date object after hydration, or null before.
 */
export function useHydrationSafeDate(): Date | null {
  const [safeDate, setSafeDate] = useState<Date | null>(null);

  useEffect(() => {
    // This effect runs only on the client, after the initial render.
    // It sets the date, triggering a re-render with the correct client-side date.
    setSafeDate(new Date());
  }, []); // Empty dependency array ensures this runs only once on mount

  return safeDate;
}
