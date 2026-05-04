import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useAutoRefresh from '../../hooks/useAutoRefresh';
import useDataSync from '../../hooks/useDataSync';
import { api } from '../../services/api';
import { DATA_CHANNELS } from '../../utils/dataBroadcast';

const DEFAULT_ERROR_MESSAGE = 'Unable to load notifications right now.';
const SEEN_STORAGE_KEY_PREFIX = 'hris_notification_seen_at';
const ORGANIZATION_SCOPE_ROLES = new Set(['Admin', 'HR Head', 'Regional Director']);
const SELF_SERVICE_BASE_PATHS = {
  Admin: '/dashboard/my-request',
  Chief: '/chiefpage/request',
  Employee: '/employeepage/request',
  'HR Staff': '/hrstaffpage/request',
  'HR Head': '/hrpage/request',
  'Regional Director': '/rdpage/request',
};
const APPROVAL_BASE_PATHS = {
  Admin: '/dashboard/request',
  'HR Head': '/hrpage/request-approval',
  'Regional Director': '/rdpage/request-approval',
};
const REQUEST_TYPE_PATHS = {
  compensatory: '/comp-time-off',
  leave: '',
  'pass-slip': '/pass-slips',
  travel: '/travel-orders',
};

function getSeenStorageKey(userId) {
  return `${SEEN_STORAGE_KEY_PREFIX}:${userId}`;
}

function readSeenAt(userId) {
  if (typeof window === 'undefined' || !userId) {
    return '';
  }

  try {
    return window.localStorage.getItem(getSeenStorageKey(userId)) ?? '';
  } catch {
    return '';
  }
}

function writeSeenAt(userId, timestamp) {
  if (typeof window === 'undefined' || !userId || !timestamp) {
    return;
  }

  try {
    window.localStorage.setItem(getSeenStorageKey(userId), timestamp);
  } catch {
  }
}

function getLatestNotificationTimestamp(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return '';
  }

  return items[0]?.timestamp ?? '';
}

function parseNotificationTimestamp(timestamp) {
  if (!timestamp) {
    return Number.NaN;
  }

  return Date.parse(String(timestamp).replace(' ', 'T'));
}

function countUnreadNotifications(items, seenAt) {
  if (!Array.isArray(items) || items.length === 0) {
    return 0;
  }

  const seenTimestamp = parseNotificationTimestamp(seenAt);

  if (!seenAt || Number.isNaN(seenTimestamp)) {
    return items.length;
  }

  return items.filter((item) => {
    const itemTimestamp = parseNotificationTimestamp(item?.timestamp ?? '');

    if (Number.isNaN(itemTimestamp)) {
      return true;
    }

    return itemTimestamp > seenTimestamp;
  }).length;
}

function formatUnreadCount(count) {
  if (count > 99) {
    return '99+';
  }

  return String(count);
}

function formatNotificationTime(timestamp) {
  if (!timestamp) {
    return 'Just now';
  }

  const parsedTimestamp = parseNotificationTimestamp(timestamp);

  if (Number.isNaN(parsedTimestamp)) {
    return 'Just now';
  }

  const notificationDate = new Date(parsedTimestamp);

  const diffInMinutes = Math.round((notificationDate.getTime() - Date.now()) / 60000);
  const absoluteMinutes = Math.abs(diffInMinutes);

  if (absoluteMinutes < 1) {
    return 'Just now';
  }

  if (absoluteMinutes < 60) {
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
      diffInMinutes,
      'minute',
    );
  }

  const diffInHours = Math.round(diffInMinutes / 60);

  if (Math.abs(diffInHours) < 24) {
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
      diffInHours,
      'hour',
    );
  }

  const diffInDays = Math.round(diffInHours / 24);

  if (Math.abs(diffInDays) < 7) {
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
      diffInDays,
      'day',
    );
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(notificationDate);
}

function getNotificationDestination(notification, userRole) {
  const suffix = REQUEST_TYPE_PATHS[notification?.requestType] ?? '';
  const hasOrganizationScope = ORGANIZATION_SCOPE_ROLES.has(userRole);
  const basePath = hasOrganizationScope
    ? APPROVAL_BASE_PATHS[userRole]
    : SELF_SERVICE_BASE_PATHS[userRole];

  if (!basePath) {
    return '';
  }

  return `${basePath}${suffix}`;
}

export default function NotificationBell({ user }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [scope, setScope] = useState('self');
  const [seenAt, setSeenAt] = useState(() => readSeenAt(user?.id));
  const userId = user?.id ?? null;
  const userRole = user?.role ?? '';
  const unreadCount = countUnreadNotifications(notifications, seenAt);

  useEffect(() => {
    setSeenAt(readSeenAt(userId));
    setNotifications([]);
    setError('');
    setPendingCount(0);
    setScope('self');
  }, [userId]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const loadNotifications = useCallback(async (showLoader = false) => {
    if (!userId) {
      return;
    }

    if (showLoader) {
      setIsLoading(true);
    }

    try {
      const response = await api.get('/notification.php', {
        params: {
          limit: 18,
          user_id: userId,
        },
      });

      setNotifications(
        Array.isArray(response.data?.notifications) ? response.data.notifications : [],
      );
      setPendingCount(Number(response.data?.pendingCount) || 0);
      setScope(response.data?.scope === 'organization' ? 'organization' : 'self');
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || DEFAULT_ERROR_MESSAGE);
    } finally {
      if (showLoader) {
        setIsLoading(false);
      }
    }
  }, [userId]);

  // Initial load with loading spinner.
  useEffect(() => {
    if (userId) {
      void loadNotifications(true);
    }
  }, [userId, loadNotifications]);

  // Auto-refresh every 10 seconds silently in the background.
  useAutoRefresh(
    () => { void loadNotifications(false); },
    { enabled: Boolean(userId) },
  );

  // Real-time sync: refresh notifications when another tab triggers a data change.
  useDataSync(
    [DATA_CHANNELS.NOTIFICATIONS],
    () => {
      if (!userId) { return; }
      void loadNotifications(false);
    },
    { enabled: Boolean(userId) },
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const latestTimestamp = getLatestNotificationTimestamp(notifications);

    if (!latestTimestamp) {
      return;
    }

    writeSeenAt(userId, latestTimestamp);
    setSeenAt(latestTimestamp);
  }, [isOpen, notifications, userId]);

  const markAllAsRead = () => {
    const latestTimestamp = getLatestNotificationTimestamp(notifications) || new Date().toISOString();

    writeSeenAt(userId, latestTimestamp);
    setSeenAt(latestTimestamp);
  };

  const handleToggle = () => {
    setIsOpen((currentValue) => {
      const nextValue = !currentValue;

      if (nextValue) {
        markAllAsRead();
      }

      return nextValue;
    });
  };

  const handleNotificationSelect = (notification) => {
    const destination = getNotificationDestination(notification, userRole);

    markAllAsRead();
    setIsOpen(false);

    if (destination) {
      navigate(destination);
    }
  };

  return (
    <div className="notification-bell" ref={containerRef}>
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} new)` : ''}`}
        className={`admin-top-header-icon admin-top-header-icon-accent notification-bell-trigger${
          isOpen ? ' is-active' : ''
        }${unreadCount > 0 ? ' has-unread' : ''}`}
        onClick={handleToggle}
        type="button"
      >
        <Bell size={18} strokeWidth={2.2} />
        {unreadCount > 0 ? (
          <span className="notification-bell-badge">{formatUnreadCount(unreadCount)}</span>
        ) : null}
      </button>

      {isOpen ? (
        <div
          aria-label="Notifications"
          className="notification-bell-panel"
          role="dialog"
        >
          <div className="notification-bell-panel-header">
            <div>
              <p className="notification-bell-kicker">
                {scope === 'organization' ? 'Request Transactions' : 'My Transactions'}
              </p>
              <h3>Notifications</h3>
              <p className="notification-bell-summary">
                {scope === 'organization'
                  ? `${pendingCount} pending request${pendingCount === 1 ? '' : 's'} awaiting action`
                  : `${notifications.length} recent request update${notifications.length === 1 ? '' : 's'}`}
              </p>
            </div>

            <button
              className="notification-bell-read-all"
              onClick={markAllAsRead}
              type="button"
            >
              <CheckCheck size={15} strokeWidth={2.2} />
              <span>Mark all read</span>
            </button>
          </div>

          <div className="notification-bell-panel-body">
            {isLoading ? (
              <div className="notification-bell-state">Loading notifications...</div>
            ) : error ? (
              <div className="notification-bell-state is-error">{error}</div>
            ) : notifications.length === 0 ? (
              <div className="notification-bell-state">No transaction notifications yet.</div>
            ) : (
              notifications.map((notification) => (
                <button
                  className="notification-bell-item"
                  key={notification.id}
                  onClick={() => handleNotificationSelect(notification)}
                  type="button"
                >
                  <span
                    className={`notification-bell-item-dot notification-bell-item-dot--${
                      notification.tone || 'pending'
                    }`}
                  />

                  <span className="notification-bell-item-copy">
                    <span className="notification-bell-item-head">
                      <strong>{notification.title || 'Request update'}</strong>
                      <time>{formatNotificationTime(notification.timestamp)}</time>
                    </span>

                    <span className="notification-bell-item-text">
                      {notification.description || 'Request activity recorded.'}
                    </span>

                    <span className="notification-bell-item-meta">
                      {[notification.requestTypeLabel, notification.statusLabel]
                        .filter(Boolean)
                        .join(' - ')}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
