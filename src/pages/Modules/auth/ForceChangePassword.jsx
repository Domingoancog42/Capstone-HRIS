import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { api } from '../../../services/api';

export default function ForceChangePassword({ user, onPasswordChanged, onCancel }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const logoImage = `${process.env.PUBLIC_URL}/MGB-logo.png`;
  const backgroundImage = `${process.env.PUBLIC_URL}/Background.jpg`;
  const backgroundStyle = {
    backgroundImage: `url(${backgroundImage})`,
  };

  const hasLowercase = /[a-z]/.test(newPassword);
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
  const hasMinLength = newPassword.length >= 8;
  const passwordsMatch = newPassword !== '' && newPassword === confirmPassword;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }

    if (!newPassword) {
      setError('Please enter a new password.');
      return;
    }

    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    if (!hasMinLength) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    const categoryCount = [hasLowercase, hasUppercase, hasNumber, hasSpecial].filter(Boolean).length;
    if (categoryCount < 3) {
      setError('Password must contain at least 3 of: lowercase, uppercase, number, special character.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      await api.post('/force-change-password.php', {
        user_id: user.id,
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      onPasswordChanged();
    } catch (err) {
      const message =
        err.response?.data?.message || 'Unable to change password right now. Please try again.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-shell login-template">
      <div aria-hidden="true" className="login-template__background" style={backgroundStyle} />
      <div aria-hidden="true" className="login-template__backdrop" />
      <section className="login-template__stage">
        <div className="login-template__panel">
          <div className="login-template__brand">
            <div className="login-template__panel-seal">
              <img alt="MGB logo" className="login-template__panel-logo" src={logoImage} />
            </div>

            <div className="login-template__brand-copy">
              <p className="login-template__brand-kicker">Mines and Geosciences Bureau</p>
              <h1>Human Resources Information System</h1>
              <p>DENR Region X, Macabalan, Cagayan de Oro City</p>
            </div>
          </div>

          <form className="auth-form login-template__form" onSubmit={handleSubmit}>
            <div className="login-template__force-header">
              <div className="login-template__force-icon-shell">
                <ShieldCheck size={22} strokeWidth={1.9} />
              </div>
              <h2 className="login-template__force-title">Change Your Password</h2>
              <p className="login-template__force-subtitle">
                For security purposes, you must change your password before accessing the dashboard.
              </p>
            </div>

            <label
              className={`auth-field login-template__field${currentPassword ? ' is-filled' : ''}`}
              htmlFor="current-password"
            >
              <span><span className="login-template__required">*</span>Current Password</span>
              <div className="auth-password-row login-template__password-row">
                <input
                  autoComplete="current-password"
                  id="current-password"
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your temporary password"
                  required
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                />

                <button
                  aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  className="auth-password-toggle login-template__password-toggle"
                  onClick={() => setShowCurrentPassword((value) => !value)}
                  type="button"
                >
                  {showCurrentPassword ? <EyeOff size={16} strokeWidth={2.2} /> : <Eye size={16} strokeWidth={2.2} />}
                </button>
              </div>
            </label>

            <label
              className={`auth-field login-template__field${newPassword ? ' is-filled' : ''}`}
              htmlFor="new-password"
            >
              <span><span className="login-template__required">*</span>New Password</span>
              <div className="auth-password-row login-template__password-row">
                <input
                  autoComplete="new-password"
                  id="new-password"
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your new password"
                  required
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                />

                <button
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  className="auth-password-toggle login-template__password-toggle"
                  onClick={() => setShowNewPassword((value) => !value)}
                  type="button"
                >
                  {showNewPassword ? <EyeOff size={16} strokeWidth={2.2} /> : <Eye size={16} strokeWidth={2.2} />}
                </button>
              </div>
            </label>

            <label
              className={`auth-field login-template__field${confirmPassword ? ' is-filled' : ''}`}
              htmlFor="confirm-password"
            >
              <span><span className="login-template__required">*</span>Confirm New Password</span>
              <div className="auth-password-row login-template__password-row">
                <input
                  autoComplete="new-password"
                  id="confirm-password"
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Re-enter your new password"
                  required
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                />

                <button
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="auth-password-toggle login-template__password-toggle"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  type="button"
                >
                  {showConfirmPassword ? <EyeOff size={16} strokeWidth={2.2} /> : <Eye size={16} strokeWidth={2.2} />}
                </button>
              </div>
            </label>

            {newPassword ? (
              <div className="login-template__requirements">
                <p className="login-template__requirements-title">Password requirements:</p>
                <ul className="login-template__requirements-list">
                  <li className={hasMinLength ? 'is-met' : ''}>At least 8 characters</li>
                  <li className={hasLowercase ? 'is-met' : ''}>Lowercase letter (a-z)</li>
                  <li className={hasUppercase ? 'is-met' : ''}>Uppercase letter (A-Z)</li>
                  <li className={hasNumber ? 'is-met' : ''}>Number (0-9)</li>
                  <li className={hasSpecial ? 'is-met' : ''}>Special character (!@#$...)</li>
                  {confirmPassword ? (
                    <li className={passwordsMatch ? 'is-met' : ''}>Passwords match</li>
                  ) : null}
                </ul>
              </div>
            ) : null}

            {error ? <p className="auth-error">{error}</p> : null}

            <button className="auth-submit login-template__submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Changing password...' : 'Change Password & Continue'}
            </button>

            <button
              className="login-template__secondary-action"
              disabled={isSubmitting}
              onClick={onCancel}
              type="button"
            >
              Back to Login
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
