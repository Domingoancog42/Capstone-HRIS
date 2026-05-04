import { useEffect, useRef } from 'react';

/**
 * Auto-refresh interval in milliseconds (10 seconds).
 */
const AUTO_REFRESH_INTERVAL_MS = 10000;

/**
 * Custom DOM event name fired every polling cycle to trigger
 * data refreshes across all mounted components.
 */
export const AUTO_REFRESH_EVENT = 'hris:auto-refresh';

/**
 * Starts the global auto-refresh timer.
 *
 * Fires a custom `hris:auto-refresh` DOM event every 10 seconds.  Any
 * component that listens for this event (via `useAutoRefresh`) will
 * silently re-fetch its data without a full page reload, preserving
 * form inputs, scroll positions, and other UI state.
 *
 * Also fires an immediate refresh when the tab regains visibility so
 * stale tabs catch up quickly.
 *
 * Call once from a root-level component (e.g. inside `App`).
 *
 * @param {boolean} [enabled=true] - Pass false to pause auto-refresh.
 */
export function useAutoRefreshProvider(enabled = true) {
  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const fireRefresh = () => {
      window.dispatchEvent(
        new CustomEvent(AUTO_REFRESH_EVENT, {
          detail: { timestamp: Date.now() },
        }),
      );
    };

    // Periodic polling.
    const intervalId = window.setInterval(fireRefresh, AUTO_REFRESH_INTERVAL_MS);

    // Refresh when the tab regains focus.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fireRefresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled]);
}

/**
 * React hook that calls the provided callback every time the global
 * auto-refresh timer fires (every 10 seconds).
 *
 * Use this in any component that fetches data and should stay fresh
 * without requiring the user to manually reload the page.
 *
 * The callback is called **silently** — it should perform a background
 * data fetch without showing loading spinners, so the user is never
 * disrupted.
 *
 * @param {Function}  callback           - Invoked on each auto-refresh tick.
 * @param {Object}    [options]
 * @param {boolean}   [options.enabled=true] - Set to false to pause listening.
 */
export default function useAutoRefresh(callback, options = {}) {
  const { enabled = true } = options;
  const callbackRef = useRef(callback);

  // Keep the callback ref up to date without re-subscribing.
  useEffect(() => {
    callbackRef.current = callback;
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const handleRefresh = () => {
      if (typeof callbackRef.current === 'function') {
        callbackRef.current();
      }
    };

    window.addEventListener(AUTO_REFRESH_EVENT, handleRefresh);

    return () => {
      window.removeEventListener(AUTO_REFRESH_EVENT, handleRefresh);
    };
  }, [enabled]);
}
