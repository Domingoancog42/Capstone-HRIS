import { useEffect, useRef } from 'react';
import { onDataChange } from '../utils/dataBroadcast';

/**
 * React hook that listens for real-time data-change broadcasts from other
 * browser tabs/windows and calls the provided callback when relevant
 * changes are detected.
 *
 * @param {string|string[]} channels - Data channel(s) to listen to (e.g. 'leave-requests').
 *                                     Pass an empty array to listen to ALL changes.
 * @param {Function}        callback - Invoked with the change event when a broadcast arrives.
 *                                     Typically triggers a data refetch.
 * @param {Object}          [options]
 * @param {boolean}         [options.enabled=true] - Set to false to pause listening.
 */
export default function useDataSync(channels, callback, options = {}) {
  const { enabled = true } = options;
  const callbackRef = useRef(callback);

  // Keep the callback ref up to date without causing re-subscriptions.
  useEffect(() => {
    callbackRef.current = callback;
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const normalizedChannels = Array.isArray(channels) ? channels : [channels];

    const unsubscribe = onDataChange(normalizedChannels, (event) => {
      if (typeof callbackRef.current === 'function') {
        callbackRef.current(event);
      }
    });

    return unsubscribe;
  }, [
    enabled,
    // Serialize channels to a stable string so array reference changes
    // don't cause unnecessary re-subscriptions.
    Array.isArray(channels) ? channels.join(',') : channels,
  ]);
}
