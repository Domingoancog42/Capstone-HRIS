import React, { useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Swal from 'sweetalert2';
import AdminDashboard from './pages/adminpage/AdminDashboard';
import ChiefDashboard from './pages/chiefpage/Chiefdashboard';
import EmployeeDashboard from './pages/employeepage/Employeedashboard';
import HrDashboard from './pages/Hrpage/Hrdashboard';
import HrStaffDashboard from './pages/hrstaffpage/Hrstaffdashboard';
import LoginPage from './components/login/login';
import ForceChangePassword from './pages/Modules/auth/ForceChangePassword';
import TwoFactorVerification from './pages/Modules/auth/TwoFactorVerification';
import RegionalDirectorDashboard from './pages/rdpage/Rddashboard';
import { useAutoRefreshProvider } from './hooks/useAutoRefresh';
import { api, SESSION_EXPIRED_EVENT } from './services/api';
import { getDashboardPathForRole, getProfilePathForRole } from './utils/roles';
import {
  fetchSystemSettings,
  getStoredSystemSettings,
  storeSystemSettings,
} from './utils/systemSettings';

const STORAGE_KEY = 'hris_user_session';
const LEGACY_STORAGE_KEY = 'hris_admin_session';
const SESSION_EXPIRED_MESSAGE = 'Session expired due to inactivity.';
const INACTIVE_ACCOUNT_MESSAGE = 'Your account is no longer active. You have been signed out.';
const SESSION_TOUCH_THROTTLE_MS = 10000;
const SESSION_CHECK_INTERVAL_MS = 1000;
const SESSION_VALIDATION_INTERVAL_MS = 15000;
const SESSION_WARNING_WINDOW_MS = 60000;
const MIN_SESSION_WARNING_WINDOW_MS = 5000;
const TRANSIENT_LOGIN_ERROR_MS = 2000;
const INACTIVE_ACCOUNT_ALERT_TIMER_MS = 30000;
const SESSION_USER_COMPARISON_KEYS = [
  'email',
  'id',
  'must_change_password',
  'name',
  'passwordExpiry',
  'role',
  'sessionTimeoutMinutes',
  'status',
  'username',
];

function clearStoredUserSession() {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);
}

function getSessionTimeoutMinutes(sessionUser = null) {
  const sessionTimeoutMinutes = Number.parseInt(
    sessionUser?.sessionTimeoutMinutes,
    10,
  );

  if (Number.isFinite(sessionTimeoutMinutes) && sessionTimeoutMinutes > 0) {
    return sessionTimeoutMinutes;
  }

  return getStoredSystemSettings().session_timeout_minutes;
}

function syncSessionTimeoutSetting(sessionUser) {
  const sessionTimeoutMinutes = Number.parseInt(
    sessionUser?.sessionTimeoutMinutes,
    10,
  );

  if (!Number.isFinite(sessionTimeoutMinutes) || sessionTimeoutMinutes <= 0) {
    return;
  }

  storeSystemSettings({
    ...getStoredSystemSettings(),
    session_timeout_minutes: sessionTimeoutMinutes,
  });
}

function parseStoredUser() {
  if (typeof window === 'undefined') {
    return null;
  }

  const savedUser =
    window.localStorage.getItem(STORAGE_KEY) ||
    window.localStorage.getItem(LEGACY_STORAGE_KEY);

  return savedUser ? JSON.parse(savedUser) : null;
}

function isStoredSessionExpired(sessionUser) {
  if (!sessionUser?.lastActivityAt) {
    return false;
  }

  const lastActivityTimestamp = Date.parse(sessionUser.lastActivityAt);

  if (Number.isNaN(lastActivityTimestamp)) {
    return false;
  }

  const timeoutMilliseconds = getSessionTimeoutMinutes(sessionUser) * 60 * 1000;

  return Date.now() - lastActivityTimestamp > timeoutMilliseconds;
}

function persistUserSession(user, options = {}) {
  if (typeof window === 'undefined') {
    return user;
  }

  const touchActivity = options.touchActivity !== false;
  const storedUser = {
    ...user,
    lastActivityAt:
      touchActivity
        ? new Date().toISOString()
        : user?.lastActivityAt || new Date().toISOString(),
  };

  syncSessionTimeoutSetting(storedUser);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(storedUser));
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);

  return storedUser;
}

function mergePersistedUserSession(currentUser, nextUserFields, options = {}) {
  if (!currentUser) {
    return currentUser;
  }

  const mergedUser = {
    ...currentUser,
    ...nextUserFields,
  };

  syncSessionTimeoutSetting(mergedUser);

  const hasChanged = SESSION_USER_COMPARISON_KEYS.some(
    (key) => currentUser?.[key] !== mergedUser?.[key],
  );

  if (!hasChanged) {
    return currentUser;
  }

  return persistUserSession(mergedUser, options);
}

function getSessionTimeoutMilliseconds(sessionUser = null) {
  return getSessionTimeoutMinutes(sessionUser) * 60 * 1000;
}

function touchStoredUserSession() {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const storedUser = parseStoredUser();

    if (!storedUser) {
      return;
    }

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...storedUser,
        lastActivityAt: new Date().toISOString(),
      }),
    );
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch (error) {
    clearStoredUserSession();
  }
}

function getSessionWarningWindowMilliseconds(timeoutMilliseconds) {
  // Keep the warning near the end of the idle period so short session
  // timeouts do not reopen the modal immediately after renewal.
  return Math.min(
    SESSION_WARNING_WINDOW_MS,
    Math.max(MIN_SESSION_WARNING_WINDOW_MS, Math.floor(timeoutMilliseconds / 2)),
  );
}

function getStoredUser() {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const parsedUser = parseStoredUser();

    if (parsedUser && window.localStorage.getItem(LEGACY_STORAGE_KEY)) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsedUser));
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }

    if (parsedUser && isStoredSessionExpired(parsedUser)) {
      clearStoredUserSession();
      return null;
    }

    return parsedUser;
  } catch (error) {
    clearStoredUserSession();
    return null;
  }
}

function ProtectedRoute({ user, requiredRole, children }) {
  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  return children;
}

export default function App() {
  const [user, setUser] = useState(getStoredUser);
  const [loginError, setLoginError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResendingTwoFactor, setIsResendingTwoFactor] = useState(false);
  const [pendingTwoFactorChallenge, setPendingTwoFactorChallenge] = useState(null);
  const [pendingPasswordChangeUser, setPendingPasswordChangeUser] = useState(null);
  const isSessionWarningOpenRef = useRef(false);
  const inactiveAccountAlertShownRef = useRef(false);
  const sessionWarningShownAtRef = useRef('');
  const isAdminUser = user?.role === 'Admin';
  const dashboardPath = getDashboardPathForRole(user?.role);

  // Global auto-refresh: fires a DOM event every 10 seconds so all pages
  // silently re-fetch their data without a full page reload.
  useAutoRefreshProvider(Boolean(user));

  useEffect(() => {
    if (!user?.id || !isAdminUser) {
      return undefined;
    }

    fetchSystemSettings().catch(() => {});
    return undefined;
  }, [isAdminUser, user?.id]);

  useEffect(() => {
    if (user || loginError !== SESSION_EXPIRED_MESSAGE) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setLoginError((currentError) =>
        currentError === SESSION_EXPIRED_MESSAGE ? '' : currentError,
      );
    }, TRANSIENT_LOGIN_ERROR_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loginError, user]);

  useEffect(() => {
    if (loginError !== INACTIVE_ACCOUNT_MESSAGE || user) {
      inactiveAccountAlertShownRef.current = false;
      return undefined;
    }

    if (inactiveAccountAlertShownRef.current) {
      return undefined;
    }

    inactiveAccountAlertShownRef.current = true;

    void Swal.fire({
      allowEscapeKey: true,
      allowOutsideClick: false,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'OK',
      icon: 'warning',
      text: INACTIVE_ACCOUNT_MESSAGE,
      timer: INACTIVE_ACCOUNT_ALERT_TIMER_MS,
      timerProgressBar: true,
      title: 'Account Inactive',
    });

    return undefined;
  }, [loginError, user]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const handleSessionExpired = (event) => {
      handleLogout(event?.detail?.message || SESSION_EXPIRED_MESSAGE);
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    };
  }, []);

  const handleLogout = (nextLoginError = '') => {
    const safeLoginError = typeof nextLoginError === 'string' ? nextLoginError : '';

    if (isSessionWarningOpenRef.current) {
      isSessionWarningOpenRef.current = false;
      Swal.close();
    }

    sessionWarningShownAtRef.current = '';
    clearStoredUserSession();
    setUser(null);
    setIsResendingTwoFactor(false);
    setPendingTwoFactorChallenge(null);
    setPendingPasswordChangeUser(null);
    setLoginError(safeLoginError);
  };

  const handleUserUpdate = (nextUserFields) => {
    if (!nextUserFields || typeof nextUserFields !== 'object') {
      return;
    }

    setUser((currentUser) => {
      if (!currentUser) {
        return currentUser;
      }

      return mergePersistedUserSession(currentUser, nextUserFields);
    });
  };

  useEffect(() => {
    if (!user?.id) {
      return undefined;
    }

    let isMounted = true;

    const validateSession = async () => {
      try {
        const response = await api.get('/session.php');

        if (!isMounted) {
          return;
        }

        if (response.data?.settings) {
          storeSystemSettings({
            ...getStoredSystemSettings(),
            ...response.data.settings,
          });
        }

        const nextSessionUser = response.data?.sessionUser ?? null;

        if (!nextSessionUser) {
          return;
        }

        setUser((currentUser) => (
          currentUser
            ? mergePersistedUserSession(currentUser, nextSessionUser, {
              touchActivity: false,
            })
            : currentUser
        ));
      } catch (error) {
      }
    };

    void validateSession();
    const intervalId = window.setInterval(() => {
      void validateSession();
    }, SESSION_VALIDATION_INTERVAL_MS);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user || user.passwordExpiry) {
      return undefined;
    }

    let isMounted = true;

    const syncSessionUser = async () => {
      try {
        const response = await api.get('/profile.php', {
          params: {
            email: user.email,
            role: user.role,
            user_id: user.id,
          },
        });
        const nextSessionUser = response.data?.sessionUser ?? null;

        if (!isMounted || !nextSessionUser?.passwordExpiry) {
          return;
        }

        setUser((currentUser) => (
          currentUser
            ? mergePersistedUserSession(currentUser, nextSessionUser, {
              touchActivity: false,
            })
            : currentUser
        ));
      } catch (error) {
      }
    };

    void syncSessionUser();

    return () => {
      isMounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      isSessionWarningOpenRef.current = false;
      sessionWarningShownAtRef.current = '';
      return undefined;
    }

    let isMounted = true;
    let lastTouchedAt = 0;
    let countdownIntervalId;

    const clearCountdownInterval = () => {
      if (countdownIntervalId) {
        window.clearInterval(countdownIntervalId);
        countdownIntervalId = undefined;
      }
    };

    const renewSession = () => {
      lastTouchedAt = Date.now();
      touchStoredUserSession();
      sessionWarningShownAtRef.current = '';
    };

    const touchSession = () => {
      if (isSessionWarningOpenRef.current) {
        return;
      }

      const now = Date.now();

      if (now - lastTouchedAt < SESSION_TOUCH_THROTTLE_MS) {
        return;
      }

      renewSession();
    };

    const showSessionWarning = async (remainingMilliseconds, sessionUser) => {
      if (!isMounted || isSessionWarningOpenRef.current) {
        return;
      }

      const warningTimer = Math.max(remainingMilliseconds, 1000);
      const initialSecondsLeft = Math.max(1, Math.ceil(warningTimer / 1000));

      isSessionWarningOpenRef.current = true;
      sessionWarningShownAtRef.current = sessionUser.lastActivityAt;

      const result = await Swal.fire({
        allowEscapeKey: false,
        allowOutsideClick: false,
        cancelButtonText: 'Log Out',
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'Stay Logged In',
        icon: 'warning',
        html: `
          <p>You have been inactive for a while.</p>
          <p>Your session will end in <strong data-session-countdown>${initialSecondsLeft}</strong> seconds.</p>
        `,
        showCancelButton: true,
        timer: warningTimer,
        timerProgressBar: true,
        title: 'Session timeout warning',
        willClose: () => {
          clearCountdownInterval();
        },
        didOpen: () => {
          const countdownElement = Swal.getHtmlContainer()?.querySelector(
            '[data-session-countdown]',
          );

          const updateCountdown = () => {
            if (!countdownElement) {
              return;
            }

            const timerLeft = Swal.getTimerLeft() ?? 0;
            countdownElement.textContent = String(
              Math.max(1, Math.ceil(timerLeft / 1000)),
            );
          };

          updateCountdown();
          countdownIntervalId = window.setInterval(updateCountdown, 250);
        },
      });

      isSessionWarningOpenRef.current = false;
      clearCountdownInterval();

      if (!isMounted) {
        return;
      }

      if (result.isConfirmed) {
        renewSession();
        return;
      }

      if (result.dismiss === Swal.DismissReason.close) {
        return;
      }

      handleLogout(
        result.dismiss === Swal.DismissReason.cancel
          ? 'You have been logged out.'
          : SESSION_EXPIRED_MESSAGE,
      );
    };

    const checkSession = () => {
      if (isSessionWarningOpenRef.current) {
        return false;
      }

      let storedUser;

      try {
        storedUser = parseStoredUser();
      } catch (error) {
        clearStoredUserSession();
        handleLogout(SESSION_EXPIRED_MESSAGE);
        return false;
      }

      if (!storedUser) {
        handleLogout(SESSION_EXPIRED_MESSAGE);
        return false;
      }

      const lastActivityTimestamp = Date.parse(storedUser.lastActivityAt);

      if (Number.isNaN(lastActivityTimestamp)) {
        return true;
      }

      const timeoutMilliseconds = getSessionTimeoutMilliseconds(storedUser);
      const remainingMilliseconds =
        timeoutMilliseconds - (Date.now() - lastActivityTimestamp);

      if (remainingMilliseconds <= 0) {
        clearStoredUserSession();
        handleLogout(SESSION_EXPIRED_MESSAGE);
        return false;
      }

      if (
        remainingMilliseconds <= getSessionWarningWindowMilliseconds(timeoutMilliseconds) &&
        sessionWarningShownAtRef.current !== storedUser.lastActivityAt
      ) {
        void showSessionWarning(remainingMilliseconds, storedUser);
        return false;
      }

      return true;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        return;
      }

      if (checkSession()) {
        touchSession();
      }
    };

    window.addEventListener('click', touchSession);
    window.addEventListener('mousemove', touchSession);
    window.addEventListener('pointerdown', touchSession);
    window.addEventListener('pointermove', touchSession);
    window.addEventListener('keydown', touchSession);
    window.addEventListener('scroll', touchSession);
    window.addEventListener('touchstart', touchSession);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intervalId = window.setInterval(checkSession, SESSION_CHECK_INTERVAL_MS);
    checkSession();

    return () => {
      isMounted = false;
      window.removeEventListener('click', touchSession);
      window.removeEventListener('mousemove', touchSession);
      window.removeEventListener('pointerdown', touchSession);
      window.removeEventListener('pointermove', touchSession);
      window.removeEventListener('keydown', touchSession);
      window.removeEventListener('scroll', touchSession);
      window.removeEventListener('touchstart', touchSession);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearInterval(intervalId);
      clearCountdownInterval();

      if (isSessionWarningOpenRef.current) {
        isSessionWarningOpenRef.current = false;
        Swal.close();
      }
    };
  }, [user]);

  const completeAuthenticatedLogin = async (nextUser) => {
    if (!nextUser) {
      throw new Error('Login response did not include a user.');
    }

    if (nextUser.must_change_password) {
      setPendingPasswordChangeUser(nextUser);
      return;
    }

    const storedUser = persistUserSession(nextUser);
    const userRole = nextUser.role || 'User';

    await Swal.fire({
      icon: 'success',
      position: 'top-end',
      padding: '0.75rem 1rem',
      showConfirmButton: false,
      text: 'Login successful',
      timer: 2000,
      timerProgressBar: true,
      toast: true,
      title: `Welcome, ${userRole}`,
      width: '18rem',
    });

    setUser(storedUser);
  };

  const handleLogin = async (credentials) => {
    setIsSubmitting(true);
    setLoginError('');

    try {
      const response = await api.post('/login.php', credentials);

      if (response.data?.requires_two_factor) {
        setPendingPasswordChangeUser(null);
        setPendingTwoFactorChallenge({
          ...(response.data?.two_factor ?? {}),
          message: response.data?.message ?? '',
        });
        return;
      }

      setPendingTwoFactorChallenge(null);
      await completeAuthenticatedLogin(response.data?.user ?? null);
    } catch (error) {
      const message =
        error.response?.data?.message || 'Unable to sign in. Please try again.';
      setLoginError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyTwoFactor = async ({ code }) => {
    setIsSubmitting(true);
    setLoginError('');

    try {
      const response = await api.post('/login.php?action=verify-two-factor', { code });
      setPendingTwoFactorChallenge(null);
      await completeAuthenticatedLogin(response.data?.user ?? null);
    } catch (error) {
      if (error.response?.data?.two_factor) {
        setPendingTwoFactorChallenge((currentChallenge) => ({
          ...(currentChallenge ?? {}),
          ...error.response.data.two_factor,
          message: currentChallenge?.message ?? '',
        }));
      }

      const message =
        error.response?.data?.message || 'Unable to verify the code right now. Please try again.';
      setLoginError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendTwoFactor = async () => {
    setIsResendingTwoFactor(true);
    setLoginError('');

    try {
      const response = await api.post('/login.php?action=resend-two-factor', {});
      setPendingTwoFactorChallenge((currentChallenge) => ({
        ...(currentChallenge ?? {}),
        ...(response.data?.two_factor ?? {}),
        message: response.data?.message ?? 'A new verification code has been sent to your email.',
      }));
    } catch (error) {
      if (error.response?.data?.two_factor) {
        setPendingTwoFactorChallenge((currentChallenge) => ({
          ...(currentChallenge ?? {}),
          ...error.response.data.two_factor,
          message: currentChallenge?.message ?? '',
        }));
      }

      const message =
        error.response?.data?.message || 'Unable to resend the verification code right now.';
      setLoginError(message);
    } finally {
      setIsResendingTwoFactor(false);
    }
  };

  const handlePasswordChanged = async () => {
    if (!pendingPasswordChangeUser) {
      return;
    }

    const updatedUser = {
      ...pendingPasswordChangeUser,
      must_change_password: false,
    };

    const storedUser = persistUserSession(updatedUser);
    setPendingPasswordChangeUser(null);

    await Swal.fire({
      icon: 'success',
      position: 'top-end',
      padding: '0.75rem 1rem',
      showConfirmButton: false,
      timer: 2000,
      timerProgressBar: true,
      toast: true,
      title: 'Password changed! Redirecting...',
      width: '18rem',
    });

    setUser(storedUser);
  };

  const handleCancelPasswordChange = () => {
    setPendingPasswordChangeUser(null);
    setLoginError('');
  };

  const handleCancelTwoFactor = () => {
    setPendingTwoFactorChallenge(null);
    setLoginError('');
    setIsResendingTwoFactor(false);
    void api.post('/logout.php').catch(() => {});
  };

  return (
    <Routes>
      <Route
        element={
          user ? (
            <Navigate replace to={dashboardPath} />
          ) : pendingPasswordChangeUser ? (
            <ForceChangePassword
              user={pendingPasswordChangeUser}
              onPasswordChanged={handlePasswordChanged}
              onCancel={handleCancelPasswordChange}
            />
          ) : pendingTwoFactorChallenge ? (
            <TwoFactorVerification
              challenge={pendingTwoFactorChallenge}
              error={loginError}
              isResending={isResendingTwoFactor}
              isSubmitting={isSubmitting}
              onBack={handleCancelTwoFactor}
              onResend={handleResendTwoFactor}
              onVerify={handleVerifyTwoFactor}
            />
          ) : (
            <LoginPage
              error={loginError}
              isSubmitting={isSubmitting}
              onLogin={handleLogin}
            />
          )
        }
        path="/"
      />
      <Route
        element={
          <ProtectedRoute user={user}>
            <Navigate replace to={getProfilePathForRole(user?.role)} />
          </ProtectedRoute>
        }
        path="/my-profile"
      />
      <Route
        element={
          <ProtectedRoute requiredRole="Admin" user={user}>
            <AdminDashboard onLogout={handleLogout} onUserUpdate={handleUserUpdate} user={user} />
          </ProtectedRoute>
        }
        path="/dashboard/*"
      />
      <Route
        element={
          <ProtectedRoute requiredRole="HR Head" user={user}>
            <HrDashboard
              onLogout={handleLogout}
              onUserUpdate={handleUserUpdate}
              user={user}
            />
          </ProtectedRoute>
        }
        path="/hrpage/*"
      />
      <Route
        element={
          <ProtectedRoute requiredRole="HR Staff" user={user}>
            <HrStaffDashboard
              onLogout={handleLogout}
              onUserUpdate={handleUserUpdate}
              user={user}
            />
          </ProtectedRoute>
        }
        path="/hrstaffpage/*"
      />
      <Route
        element={
          <ProtectedRoute requiredRole="Regional Director" user={user}>
            <RegionalDirectorDashboard
              onLogout={handleLogout}
              onUserUpdate={handleUserUpdate}
              user={user}
            />
          </ProtectedRoute>
        }
        path="/rdpage/*"
      />
      <Route
        element={
          <ProtectedRoute requiredRole="Chief" user={user}>
            <ChiefDashboard
              onLogout={handleLogout}
              onUserUpdate={handleUserUpdate}
              user={user}
            />
          </ProtectedRoute>
        }
        path="/chiefpage/*"
      />
      <Route
        element={
          <ProtectedRoute requiredRole="Employee" user={user}>
            <EmployeeDashboard
              onLogout={handleLogout}
              onUserUpdate={handleUserUpdate}
              user={user}
            />
          </ProtectedRoute>
        }
        path="/employeepage/*"
      />
      <Route
        element={<Navigate replace to={user ? dashboardPath : '/'} />}
        path="*"
      />
    </Routes>
  );
}
