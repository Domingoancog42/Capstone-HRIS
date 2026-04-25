import { api } from '../services/api';

export const SYSTEM_SETTINGS_STORAGE_KEY = 'hris_system_settings';

export const DEFAULT_SYSTEM_SETTINGS = {
  backup_auto_enabled: 0,
  backup_frequency: 'weekly',
  backup_retention_count: 30,
  backup_schedule_time: '02:00',
  backup_scope_tables: 'all',
  compensatory_limit: 0,
  leave_request_limit: 0,
  lockout_duration_minutes: 15,
  math_captcha_enabled: 1,
  max_login_attempts: 5,
  pass_slip_limit: 0,
  password_expiry_days: 90,
  password_max_length: 64,
  password_min_category_count: 3,
  password_min_length: 8,
  password_reset_expiry_minutes: 15,
  session_timeout_minutes: 30,
  travel_order_limit: 0,
  two_factor_enabled: 1,
};

function normalizeInteger(value, fallbackValue, minValue, maxValue) {
  const parsedValue = Number.parseInt(value, 10);

  if (!Number.isFinite(parsedValue)) {
    return fallbackValue;
  }

  return Math.max(minValue, Math.min(maxValue, parsedValue));
}

function normalizeToggle(value, fallbackValue) {
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }

  const normalizedValue = String(value ?? '').trim().toLowerCase();

  if (['1', 'true', 'yes', 'on'].includes(normalizedValue)) {
    return 1;
  }

  if (['0', 'false', 'no', 'off'].includes(normalizedValue)) {
    return 0;
  }

  return fallbackValue;
}

function normalizeBackupFrequency(value, fallbackValue) {
  const normalizedValue = String(value ?? '').trim().toLowerCase();

  if (['daily', 'weekly', 'monthly'].includes(normalizedValue)) {
    return normalizedValue;
  }

  return fallbackValue;
}

function normalizeBackupScheduleTime(value, fallbackValue) {
  const normalizedValue = String(value ?? '').trim();

  if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(normalizedValue)) {
    return normalizedValue;
  }

  return fallbackValue;
}

function normalizeBackupScopeTables(value, fallbackValue) {
  const normalizedValue = String(value ?? '').trim().toLowerCase();

  if (!normalizedValue || normalizedValue === 'all') {
    return 'all';
  }

  const tableNames = Array.from(
    new Set(
      String(value ?? '')
        .split(',')
        .map((tableName) => tableName.trim())
        .filter((tableName) => /^[A-Za-z0-9_]+$/.test(tableName)),
    ),
  );

  return tableNames.length ? tableNames.join(',') : fallbackValue;
}

export function normalizeSystemSettings(settings = {}) {
  return {
    backup_auto_enabled: normalizeToggle(
      settings.backup_auto_enabled,
      DEFAULT_SYSTEM_SETTINGS.backup_auto_enabled,
    ),
    backup_frequency: normalizeBackupFrequency(
      settings.backup_frequency,
      DEFAULT_SYSTEM_SETTINGS.backup_frequency,
    ),
    backup_retention_count: normalizeInteger(
      settings.backup_retention_count,
      DEFAULT_SYSTEM_SETTINGS.backup_retention_count,
      0,
      365,
    ),
    backup_schedule_time: normalizeBackupScheduleTime(
      settings.backup_schedule_time,
      DEFAULT_SYSTEM_SETTINGS.backup_schedule_time,
    ),
    backup_scope_tables: normalizeBackupScopeTables(
      settings.backup_scope_tables,
      DEFAULT_SYSTEM_SETTINGS.backup_scope_tables,
    ),
    compensatory_limit: normalizeInteger(
      settings.compensatory_limit,
      DEFAULT_SYSTEM_SETTINGS.compensatory_limit,
      0,
      99999,
    ),
    leave_request_limit: normalizeInteger(
      settings.leave_request_limit,
      DEFAULT_SYSTEM_SETTINGS.leave_request_limit,
      0,
      99999,
    ),
    lockout_duration_minutes: normalizeInteger(
      settings.lockout_duration_minutes,
      DEFAULT_SYSTEM_SETTINGS.lockout_duration_minutes,
      1,
      1440,
    ),
    math_captcha_enabled: normalizeToggle(
      settings.math_captcha_enabled,
      DEFAULT_SYSTEM_SETTINGS.math_captcha_enabled,
    ),
    max_login_attempts: normalizeInteger(
      settings.max_login_attempts,
      DEFAULT_SYSTEM_SETTINGS.max_login_attempts,
      1,
      20,
    ),
    pass_slip_limit: normalizeInteger(
      settings.pass_slip_limit,
      DEFAULT_SYSTEM_SETTINGS.pass_slip_limit,
      0,
      99999,
    ),
    password_expiry_days: normalizeInteger(
      settings.password_expiry_days,
      DEFAULT_SYSTEM_SETTINGS.password_expiry_days,
      0,
      3650,
    ),
    password_max_length: normalizeInteger(
      settings.password_max_length,
      DEFAULT_SYSTEM_SETTINGS.password_max_length,
      6,
      256,
    ),
    password_min_category_count: normalizeInteger(
      settings.password_min_category_count,
      DEFAULT_SYSTEM_SETTINGS.password_min_category_count,
      1,
      4,
    ),
    password_min_length: normalizeInteger(
      settings.password_min_length,
      DEFAULT_SYSTEM_SETTINGS.password_min_length,
      8,
      128,
    ),
    password_reset_expiry_minutes: normalizeInteger(
      settings.password_reset_expiry_minutes,
      DEFAULT_SYSTEM_SETTINGS.password_reset_expiry_minutes,
      5,
      120,
    ),
    session_timeout_minutes: normalizeInteger(
      settings.session_timeout_minutes,
      DEFAULT_SYSTEM_SETTINGS.session_timeout_minutes,
      1,
      1440,
    ),
    travel_order_limit: normalizeInteger(
      settings.travel_order_limit,
      DEFAULT_SYSTEM_SETTINGS.travel_order_limit,
      0,
      99999,
    ),
    two_factor_enabled: normalizeToggle(
      settings.two_factor_enabled,
      DEFAULT_SYSTEM_SETTINGS.two_factor_enabled,
    ),
  };
}

export function getStoredSystemSettings() {
  if (typeof window === 'undefined') {
    return DEFAULT_SYSTEM_SETTINGS;
  }

  try {
    const rawValue = window.localStorage.getItem(SYSTEM_SETTINGS_STORAGE_KEY);

    if (!rawValue) {
      return DEFAULT_SYSTEM_SETTINGS;
    }

    return normalizeSystemSettings(JSON.parse(rawValue));
  } catch (error) {
    return DEFAULT_SYSTEM_SETTINGS;
  }
}

export function storeSystemSettings(settings) {
  const normalizedSettings = normalizeSystemSettings(settings);

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(
      SYSTEM_SETTINGS_STORAGE_KEY,
      JSON.stringify(normalizedSettings),
    );
  }

  return normalizedSettings;
}

export async function fetchSystemSettings() {
  const response = await api.get('/app-settings.php');
  return storeSystemSettings(response.data?.settings ?? DEFAULT_SYSTEM_SETTINGS);
}
