import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';

const BADGE_MAX_COUNT = 99;
const REFRESH_INTERVAL_MS = 10000;
const STATUS_PENDING = 1;
const STATUS_AWAITING_REGIONAL_DIRECTOR = 5;
const ROLE_ADMIN = 'admin';
const ROLE_HR_HEAD = 'hr head';
const ROLE_REGIONAL_DIRECTOR = 'regional director';
const EMPTY_REQUEST_APPROVAL_COUNTS = {
  compensatoryRequests: 0,
  leaveRequests: 0,
  passSlips: 0,
  total: 0,
  travelOrders: 0,
};
const REQUEST_APPROVAL_SOURCES = [
  {
    countKey: 'leaveRequests',
    endpoint: '/leave-requests.php',
    responseKey: 'requests',
  },
  {
    countKey: 'travelOrders',
    endpoint: '/travel-orders.php',
    responseKey: 'travelOrders',
  },
  {
    countKey: 'compensatoryRequests',
    endpoint: '/compensatory.php',
    responseKey: 'compensatoryRequests',
  },
  {
    countKey: 'passSlips',
    endpoint: '/pass-slips.php',
    responseKey: 'passSlips',
  },
];
const REQUEST_APPROVAL_BADGE_CONFIG = {
  'Comp. Time Off': {
    countKey: 'compensatoryRequests',
    title: 'pending compensatory time off requests',
  },
  'Leave Requests': {
    countKey: 'leaveRequests',
    title: 'pending leave requests',
  },
  'Pass Slips': {
    countKey: 'passSlips',
    title: 'pending pass slips',
  },
  'Travel Orders': {
    countKey: 'travelOrders',
    title: 'pending travel orders',
  },
};

function formatBadgeCount(count) {
  if (count > BADGE_MAX_COUNT) {
    return `${BADGE_MAX_COUNT}+`;
  }

  return String(count);
}

function normalizeRole(value) {
  return String(value || '').trim().toLowerCase();
}

function countPendingItems(items, countKey, userRole) {
  if (!Array.isArray(items)) {
    return 0;
  }

  const normalizedRole = normalizeRole(userRole);

  return items.filter((item) => {
    const status = Number(item.status);

    if (countKey !== 'leaveRequests') {
      return status === STATUS_PENDING;
    }

    if (normalizedRole === ROLE_ADMIN) {
      return status === STATUS_PENDING || status === STATUS_AWAITING_REGIONAL_DIRECTOR;
    }

    if (normalizedRole === ROLE_HR_HEAD) {
      return status === STATUS_PENDING;
    }

    if (normalizedRole === ROLE_REGIONAL_DIRECTOR) {
      return status === STATUS_AWAITING_REGIONAL_DIRECTOR;
    }

    return status === STATUS_PENDING;
  }).length;
}

function getNotifyTitle(count, description) {
  return `${count} ${description}`;
}

export function useRequestApprovalCounts(user) {
  const [counts, setCounts] = useState(EMPTY_REQUEST_APPROVAL_COUNTS);
  const userEmail = user?.email ?? '';
  const userId = user?.id ?? '';
  const userRole = user?.role ?? '';

  useEffect(() => {
    let isMounted = true;
    let refreshTimerId;

    if (!userEmail && !userId && !userRole) {
      setCounts(EMPTY_REQUEST_APPROVAL_COUNTS);
      return undefined;
    }

    const loadPendingCounts = async () => {
      const nextCounts = { ...EMPTY_REQUEST_APPROVAL_COUNTS };

      try {
        const responses = await Promise.allSettled(
          REQUEST_APPROVAL_SOURCES.map((source) => api.get(source.endpoint)),
        );

        responses.forEach((result, index) => {
          if (result.status !== 'fulfilled') {
            return;
          }

          const source = REQUEST_APPROVAL_SOURCES[index];
          nextCounts[source.countKey] = countPendingItems(
            result.value.data?.[source.responseKey],
            source.countKey,
            userRole,
          );
        });
        nextCounts.total =
          nextCounts.leaveRequests +
          nextCounts.travelOrders +
          nextCounts.compensatoryRequests +
          nextCounts.passSlips;
      } catch {
      }

      if (isMounted) {
        setCounts(nextCounts);
      }
    };

    loadPendingCounts();
    refreshTimerId = window.setInterval(loadPendingCounts, REFRESH_INTERVAL_MS);

    return () => {
      isMounted = false;

      if (refreshTimerId) {
        window.clearInterval(refreshTimerId);
      }
    };
  }, [userEmail, userId, userRole]);

  return counts;
}

export function withRequestApprovalBadges(items = [], counts = EMPTY_REQUEST_APPROVAL_COUNTS) {
  return items.map((item) => {
    if (item.label !== 'Request Approval') {
      return item;
    }

    return {
      ...item,
      children: (item.children || []).map((child) => {
        const badgeConfig = REQUEST_APPROVAL_BADGE_CONFIG[child.label];

        if (!badgeConfig) {
          return child;
        }

        const childCount = Number(counts[badgeConfig.countKey]) || 0;

        return {
          ...child,
          endAdornment: (
            <Notify
              count={childCount}
              heartbeat
              title={getNotifyTitle(childCount, badgeConfig.title)}
            />
          ),
        };
      }),
      endAdornment: (
        <Notify
          count={counts.total}
          heartbeat
          title={getNotifyTitle(counts.total, 'pending approvals')}
        />
      ),
    };
  });
}

export default function Notify({ count = 0, heartbeat = false, title = '' }) {
  if (count < 1) {
    return null;
  }

  return (
    <span
      aria-label={title}
      className={`sidebar-notify${heartbeat ? ' is-heartbeat' : ''}`}
      title={title}
    >
      <span className="sidebar-notify-count">{formatBadgeCount(count)}</span>
    </span>
  );
}
