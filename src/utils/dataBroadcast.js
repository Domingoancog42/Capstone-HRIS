/**
 * Real-time data synchronization across browser tabs/windows.
 *
 * Uses the BroadcastChannel API (supported by Chrome, Edge, Firefox, Safari 15.4+)
 * to notify all active sessions when data changes, so dashboards, tables, and
 * notifications update instantly without a manual page refresh.
 */

const CHANNEL_NAME = 'hris-data-sync';

/**
 * Well-known data channels that can be targeted for selective refresh.
 * Components subscribe to the channels they care about so they only
 * re-fetch when relevant data changes.
 */
export const DATA_CHANNELS = {
  ATTENDANCE: 'attendance',
  COMPENSATORY: 'compensatory',
  DASHBOARD: 'dashboard',
  EMPLOYEES: 'employees',
  LEAVE_BALANCE: 'leave-balance',
  LEAVE_MONETIZATION: 'leave-monetization',
  LEAVE_REQUESTS: 'leave-requests',
  LOANS: 'loans',
  NOTIFICATIONS: 'notifications',
  PASS_SLIPS: 'pass-slips',
  PAYROLL: 'payroll',
  TRAVEL_ORDERS: 'travel-orders',
  USERS: 'users',
};

/**
 * Maps backend API endpoint paths to the data channels they affect.
 * Used by the automatic broadcast interceptor to determine which
 * channels to notify after a successful mutation.
 */
const ENDPOINT_CHANNEL_MAP = {
  '/attendance.php': [DATA_CHANNELS.ATTENDANCE, DATA_CHANNELS.DASHBOARD],
  '/compensatory.php': [DATA_CHANNELS.COMPENSATORY, DATA_CHANNELS.DASHBOARD, DATA_CHANNELS.NOTIFICATIONS],
  '/deductions.php': [DATA_CHANNELS.PAYROLL, DATA_CHANNELS.DASHBOARD],
  '/designations.php': [DATA_CHANNELS.EMPLOYEES, DATA_CHANNELS.DASHBOARD],
  '/divisions.php': [DATA_CHANNELS.EMPLOYEES, DATA_CHANNELS.DASHBOARD],
  '/employees.php': [DATA_CHANNELS.EMPLOYEES, DATA_CHANNELS.DASHBOARD],
  '/leave-balance.php': [DATA_CHANNELS.LEAVE_BALANCE, DATA_CHANNELS.DASHBOARD],
  '/leave-monetization.php': [DATA_CHANNELS.LEAVE_MONETIZATION, DATA_CHANNELS.LEAVE_REQUESTS, DATA_CHANNELS.DASHBOARD, DATA_CHANNELS.NOTIFICATIONS],
  '/leave-requests.php': [DATA_CHANNELS.LEAVE_REQUESTS, DATA_CHANNELS.LEAVE_BALANCE, DATA_CHANNELS.DASHBOARD, DATA_CHANNELS.NOTIFICATIONS],
  '/leave-types.php': [DATA_CHANNELS.LEAVE_REQUESTS, DATA_CHANNELS.LEAVE_BALANCE],
  '/loans.php': [DATA_CHANNELS.LOANS, DATA_CHANNELS.DASHBOARD, DATA_CHANNELS.NOTIFICATIONS],
  '/notification.php': [DATA_CHANNELS.NOTIFICATIONS],
  '/pass-slips.php': [DATA_CHANNELS.PASS_SLIPS, DATA_CHANNELS.DASHBOARD, DATA_CHANNELS.NOTIFICATIONS],
  '/payroll.php': [DATA_CHANNELS.PAYROLL, DATA_CHANNELS.DASHBOARD],
  '/travel-orders.php': [DATA_CHANNELS.TRAVEL_ORDERS, DATA_CHANNELS.DASHBOARD, DATA_CHANNELS.NOTIFICATIONS],
  '/users.php': [DATA_CHANNELS.USERS, DATA_CHANNELS.DASHBOARD],
};

/**
 * HTTP methods that represent data mutations (create/update/delete).
 * Only these methods trigger a broadcast — GET requests are read-only.
 */
const MUTATION_METHODS = new Set(['post', 'put', 'patch', 'delete']);

let broadcastChannel = null;
const listeners = new Map();
let listenerIdCounter = 0;

/**
 * Returns the shared BroadcastChannel instance, creating it lazily.
 * Falls back gracefully if BroadcastChannel is not supported.
 */
function getChannel() {
  if (broadcastChannel) {
    return broadcastChannel;
  }

  if (typeof BroadcastChannel === 'undefined') {
    return null;
  }

  try {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);

    broadcastChannel.onmessage = (event) => {
      const message = event.data;

      if (!message || message.type !== 'data-change') {
        return;
      }

      const affectedChannels = Array.isArray(message.channels) ? message.channels : [];

      listeners.forEach((listener) => {
        const isRelevant =
          listener.channels.length === 0 ||
          affectedChannels.length === 0 ||
          listener.channels.some((channel) => affectedChannels.includes(channel));

        if (isRelevant) {
          try {
            listener.callback({
              channels: affectedChannels,
              source: message.source || 'unknown',
              timestamp: message.timestamp,
            });
          } catch (error) {
            // Listener error — swallow silently so other listeners still run.
          }
        }
      });
    };

    return broadcastChannel;
  } catch (error) {
    return null;
  }
}

/**
 * Broadcasts a data-change event to all other tabs/windows.
 *
 * @param {string[]} channels - The data channels that changed (e.g. ['leave-requests', 'notifications']).
 * @param {string}   [source] - Optional description of the source that triggered the change.
 */
export function broadcastDataChange(channels = [], source = '') {
  const channel = getChannel();

  if (!channel) {
    return;
  }

  try {
    channel.postMessage({
      channels: Array.isArray(channels) ? channels : [channels],
      source,
      timestamp: Date.now(),
      type: 'data-change',
    });
  } catch (error) {
    // BroadcastChannel may fail in certain edge cases (e.g. serialization errors).
  }
}

/**
 * Subscribes to data-change broadcasts from other tabs.
 *
 * @param {string[]}  channels - Data channels to listen to. Empty array = listen to all.
 * @param {Function}  callback - Invoked when a relevant data change is received.
 * @returns {Function} Unsubscribe function.
 */
export function onDataChange(channels, callback) {
  // Ensure the BroadcastChannel is initialized.
  getChannel();

  const listenerId = ++listenerIdCounter;

  listeners.set(listenerId, {
    callback,
    channels: Array.isArray(channels) ? channels : [channels],
  });

  return () => {
    listeners.delete(listenerId);
  };
}

/**
 * Resolves the data channels affected by a given API request URL.
 * Used by the api.js interceptor to automatically broadcast changes.
 *
 * @param {string} requestUrl - The URL of the API request (may be relative or absolute).
 * @returns {string[]} Array of affected data channel names.
 */
export function resolveAffectedChannels(requestUrl) {
  const url = String(requestUrl ?? '');

  for (const [endpoint, channels] of Object.entries(ENDPOINT_CHANNEL_MAP)) {
    if (url.includes(endpoint)) {
      return channels;
    }
  }

  return [];
}

/**
 * Returns true if the given HTTP method represents a mutation (not a read).
 *
 * @param {string} method - The HTTP method (e.g. 'get', 'post', 'put').
 * @returns {boolean}
 */
export function isMutationMethod(method) {
  return MUTATION_METHODS.has(String(method ?? '').toLowerCase());
}
