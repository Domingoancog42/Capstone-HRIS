import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import PasswordRequirementList from '../UI/PasswordRequirementList';
import { api } from '../../services/api';
import { isPasswordPolicySatisfied } from '../../utils/passwordPolicy';

const PASSWORD_RESET_INITIAL_STATE = {
  code: '',
  confirmPassword: '',
  email: '',
  password: '',
};

export default function ForgotPasswordModal({
  defaultEmail,
  isOpen,
  onClose,
  onPasswordReset,
}) {
  const [formData, setFormData] = useState(PASSWORD_RESET_INITIAL_STATE);
  const [step, setStep] = useState('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isRequestingCode, setIsRequestingCode] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setFormData({
      ...PASSWORD_RESET_INITIAL_STATE,
      email: defaultEmail,
    });
    setStep('request');
    setMessage('');
    setError('');
    setIsRequestingCode(false);
    setIsResettingPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  }, [defaultEmail, isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValue = name === 'code' ? value.replace(/\D/g, '').slice(0, 6) : value;

    setFormData((currentData) => ({
      ...currentData,
      [name]: nextValue,
    }));
    setError('');
  };

  const requestVerificationCode = async () => {
    const email = formData.email.trim();

    if (!email) {
      setError('Please enter the Gmail address linked to your account.');
      return;
    }

    setIsRequestingCode(true);
    setError('');
    setMessage('');

    try {
      const response = await api.post('/password-reset.php?action=request-code', {
        email,
      });

      setFormData((currentData) => ({
        ...currentData,
        code: '',
        confirmPassword: '',
        email,
        password: '',
      }));
      setStep('verify');
      setMessage(
        response.data?.message ||
          'If an active account exists for that email, a verification code has been sent.',
      );
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Unable to send a verification code right now. Please try again.',
      );
    } finally {
      setIsRequestingCode(false);
    }
  };

  const handleRequestCode = async (event) => {
    event.preventDefault();
    await requestVerificationCode();
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    if (!isPasswordPolicySatisfied(formData.password)) {
      setError(
        'Password must be at least 8 characters long and include at least 3 of the following: lowercase letters, uppercase letters, numbers, and special characters.',
      );
      return;
    }

    setIsResettingPassword(true);
    setError('');

    try {
      const response = await api.post('/password-reset.php?action=reset-password', {
        code: formData.code.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: response.data?.message || 'Password updated successfully.',
        width: '22rem',
      });

      onPasswordReset(formData.email.trim());
      onClose();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Unable to reset your password right now. Please try again.',
      );
    } finally {
      setIsResettingPassword(false);
    }
  };

  return (
    <div
      aria-labelledby="forgot-password-title"
      aria-modal="true"
      className="auth-modal-backdrop"
      role="dialog"
    >
      <div className="auth-modal">
        <div className="auth-modal-header">
          <div>
            <p className="auth-modal-kicker">Account Recovery</p>
            <h3 id="forgot-password-title">Forgot password?</h3>
            <p>We&apos;ll send a 6-digit code to the Gmail address linked to your account.</p>
          </div>

          <button
            aria-label="Close forgot password dialog"
            className="auth-modal-close"
            onClick={onClose}
            type="button"
          >
            &times;
          </button>
        </div>

        {step === 'request' ? (
          <form className="auth-modal-form" onSubmit={handleRequestCode}>
            <label className="auth-field" htmlFor="forgot-password-email">
              <span>Account Gmail</span>
              <input
                autoComplete="email"
                id="forgot-password-email"
                name="email"
                onChange={handleChange}
                placeholder="Enter your Gmail address"
                required
                type="email"
                value={formData.email}
              />
            </label>

            {message ? <p className="auth-success">{message}</p> : null}
            {error ? <p className="auth-error">{error}</p> : null}

            <div className="auth-modal-actions">
              <button className="auth-modal-secondary" onClick={onClose} type="button">
                Cancel
              </button>
              <button className="auth-submit" disabled={isRequestingCode} type="submit">
                {isRequestingCode ? 'Sending code...' : 'Send code'}
              </button>
            </div>
          </form>
        ) : (
          <form className="auth-modal-form" onSubmit={handleResetPassword}>
            <p className="auth-modal-note">
              Use the 6-digit code sent to <strong>{formData.email}</strong> if that address
              matches an active account.
            </p>

            {message ? <p className="auth-success">{message}</p> : null}

            <label className="auth-field" htmlFor="forgot-password-code">
              <span>Verification Code</span>
              <input
                autoComplete="one-time-code"
                id="forgot-password-code"
                inputMode="numeric"
                maxLength={6}
                name="code"
                onChange={handleChange}
                placeholder="Enter the 6-digit code"
                required
                value={formData.code}
              />
            </label>

            <label className="auth-field" htmlFor="forgot-password-new-password">
              <span>New Password</span>
              <div className="auth-password-row">
                <input
                  autoComplete="new-password"
                  id="forgot-password-new-password"
                  name="password"
                  onChange={handleChange}
                  placeholder="Enter your new password"
                  required
                  type={showNewPassword ? 'text' : 'password'}
                  value={formData.password}
                />
                <button
                  className="auth-password-toggle"
                  onClick={() => setShowNewPassword((currentValue) => !currentValue)}
                  type="button"
                >
                  {showNewPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            {formData.password ? <PasswordRequirementList password={formData.password} /> : null}

            <label className="auth-field" htmlFor="forgot-password-confirm-password">
              <span>Confirm Password</span>
              <div className="auth-password-row">
                <input
                  autoComplete="new-password"
                  id="forgot-password-confirm-password"
                  name="confirmPassword"
                  onChange={handleChange}
                  placeholder="Confirm your new password"
                  required
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                />
                <button
                  className="auth-password-toggle"
                  onClick={() => setShowConfirmPassword((currentValue) => !currentValue)}
                  type="button"
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            {error ? <p className="auth-error">{error}</p> : null}

            <div className="auth-resend-row">
              <button
                className="auth-inline-link auth-inline-link-strong"
                disabled={isRequestingCode || isResettingPassword}
                onClick={requestVerificationCode}
                type="button"
              >
                {isRequestingCode ? 'Sending another code...' : 'Send another code'}
              </button>
            </div>

            <div className="auth-modal-actions">
              <button
                className="auth-modal-secondary"
                onClick={() => {
                  setError('');
                  setStep('request');
                }}
                type="button"
              >
                Back
              </button>
              <button className="auth-submit" disabled={isResettingPassword} type="submit">
                {isResettingPassword ? 'Updating password...' : 'Update password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
