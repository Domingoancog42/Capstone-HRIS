import axios from 'axios';
import {
  broadcastDataChange,
  isMutationMethod,
  resolveAffectedChannels,
} from '../utils/dataBroadcast';

function normalizeBaseUrl(baseUrl) {
  return String(baseUrl ?? '').trim().replace(/\/+$/, '');
}

const DEFAULT_PHP_APP_BASE_PATH = '/capstone-project/hris';

function resolvePhpAppBasePath() {
  if (typeof window === 'undefined') {
    return DEFAULT_PHP_APP_BASE_PATH;
  }

  const normalizedPath = `/${String(window.location.pathname ?? '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/')}`;
  const pathMatch = normalizedPath.match(/^(.*?\/hris)(?:\/|$)/i);

  if (pathMatch?.[1]) {
    return normalizeBaseUrl(pathMatch[1]);
  }

  return DEFAULT_PHP_APP_BASE_PATH;
}

function resolveApiBaseUrl() {
  const configuredBaseUrl = normalizeBaseUrl(process.env.REACT_APP_API_BASE_URL);

  if (configuredBaseUrl) {
    return configuredBaseUrl;
  }

  if (typeof window === 'undefined') {
    return `http://localhost${DEFAULT_PHP_APP_BASE_PATH}/backend/api`;
  }

  const { hostname, protocol } = window.location;
  return normalizeBaseUrl(
    `${protocol}//${hostname}${resolvePhpAppBasePath()}/backend/api`,
  );
}

export const API_BASE_URL = resolveApiBaseUrl();

export function buildApiUrl(path = '') {
  const normalizedPath = String(path ?? '').replace(/^\/+/, '');
  return normalizedPath ? `${API_BASE_URL}/${normalizedPath}` : API_BASE_URL;
}

const SETTINGS_AUDIT_ENDPOINTS = [
  '/attendance.php',
  '/auth.php',
  '/app-settings.php',
  '/backup-data.php',
  '/designations.php',
  '/deductions.php',
  '/divisions.php',
  '/leave-types.php',
  '/leave-monetization.php',
  '/loans.php',
  '/payroll.php',
];
const STORAGE_KEYS = ['hris_user_session', 'hris_admin_session'];
const UNAUTHORIZED_EXCLUDED_ENDPOINTS = [
  '/login.php',
  '/logout.php',
  '/password-reset.php',
];

export const SESSION_EXPIRED_EVENT = 'hris:session-expired';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

function getStoredSessionUser() {
  if (typeof window === 'undefined') {
    return null;
  }

  for (const storageKey of STORAGE_KEYS) {
    try {
      const rawValue = window.localStorage.getItem(storageKey);

      if (!rawValue) {
        continue;
      }

      const parsedValue = JSON.parse(rawValue);

      if (parsedValue) {
        return parsedValue;
      }
    } catch (error) {
    }
  }

  return null;
}

function clearStoredSessionUser() {
  if (typeof window === 'undefined') {
    return;
  }

  for (const storageKey of STORAGE_KEYS) {
    window.localStorage.removeItem(storageKey);
  }
}

function shouldHandleUnauthorizedError(error) {
  if (error?.response?.status !== 401) {
    return false;
  }

  const requestUrl = String(error?.config?.url ?? '');

  return !UNAUTHORIZED_EXCLUDED_ENDPOINTS.some((endpoint) =>
    requestUrl.includes(endpoint),
  );
}

let hasDispatchedSessionExpiredEvent = false;

function dispatchSessionExpired(message) {
  if (typeof window === 'undefined' || hasDispatchedSessionExpiredEvent) {
    return;
  }

  hasDispatchedSessionExpiredEvent = true;
  clearStoredSessionUser();
  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, {
      detail: {
        message,
      },
    }),
  );

  window.setTimeout(() => {
    hasDispatchedSessionExpiredEvent = false;
  }, 0);
}

api.interceptors.request.use((config) => {
  const requestUrl = config.url ?? '';
  const shouldAttachActorHeaders = SETTINGS_AUDIT_ENDPOINTS.some((endpoint) =>
    requestUrl.includes(endpoint),
  );

  if (!shouldAttachActorHeaders) {
    return config;
  }

  const user = getStoredSessionUser();

  if (!user) {
    return config;
  }

  config.headers = {
    ...config.headers,
    'X-HRIS-Actor-Id': user.id,
    'X-HRIS-Actor-Name': user.username || user.name || user.email || 'Unknown User',
    'X-HRIS-Actor-Role': user.role || '',
  };

  return config;
});

api.interceptors.response.use(
  (response) => {
    // Auto-broadcast data changes after successful mutations.
    const method = String(response?.config?.method ?? '').toLowerCase();
    const requestUrl = response?.config?.url ?? '';

    if (isMutationMethod(method)) {
      const affectedChannels = resolveAffectedChannels(requestUrl);

      if (affectedChannels.length > 0) {
        broadcastDataChange(affectedChannels, requestUrl);
      }
    }

    return response;
  },
  (error) => {
    if (shouldHandleUnauthorizedError(error)) {
      dispatchSessionExpired(
        error.response?.data?.message || 'Session expired due to inactivity.',
      );
    }

    return Promise.reject(error);
  },
);
