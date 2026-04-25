import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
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
    <main className="auth-shell login-design login-design--force-password">
      <section className="login-design__showcase">
        <div aria-hidden="true" className="login-design__organic login-design__organic--canopy" />
        <div aria-hidden="true" className="login-design__organic login-design__organic--leaf" />
        <div aria-hidden="true" className="login-design__organic login-design__organic--seed" />
        <div aria-hidden="true" className="login-design__landscape login-design__landscape--far" />
        <div aria-hidden="true" className="login-design__landscape login-design__landscape--mid" />
        <div aria-hidden="true" className="login-design__landscape login-design__landscape--front" />

        <div className="login-design__showcase-content">
          <div className="login-design__seal-wrap">
            <div className="login-design__seal-ring">
              <img alt="MGB logo" className="login-design__seal" src={logoImage} />
            </div>
          </div>

          <div className="login-design__showcase-copy">
            <h1>Mines and Geosciences Bureau</h1>
            <p className="login-design__showcase-subtitle">Human Resources Information System</p>
          </div>
        </div>
      </section>

      <section className="login-design__form-stage">
        <div className="login-design__form-shell">
          <div className="login-design__brand">
            <div className="login-design__brand-mark">
              <img alt="MGB logo" className="login-design__brand-logo" src={logoImage} />
            </div>

            <div className="login-design__brand-copy">
              <p className="login-design__brand-title">Mines and Geosciences Bureau</p>
              <p className="login-design__brand-subtitle">Human Resources Information System</p>
            </div>
          </div>

          <div className="login-design__card login-design__card--force-password">
            <div className="login-design__card-header login-design__card-header--force-password">
              <div className="force-pw-icon-shell login-design__force-icon-shell">
                <ShieldCheck size={28} strokeWidth={1.9} />
              </div>
              <h2>Change Your Password</h2>
              <p>For security purposes, you must change your password before accessing the dashboard.</p>
            </div>

            <form className="auth-form login-design__form" onSubmit={handleSubmit}>
              <label
                className={`auth-field login-design__field${currentPassword ? ' is-filled' : ''}`}
                htmlFor="current-password"
              >
                <span><span className="login-design__required">*</span>Current Password</span>
                <div className="auth-password-row login-design__input-row">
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

                  <div className="login-design__password-tools">
                    <Lock className="login-design__input-icon login-design__input-icon--soft" size={16} strokeWidth={2.2} />
                    <button
                      aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                      className="auth-password-toggle login-design__password-toggle"
                      onClick={() => setShowCurrentPassword((value) => !value)}
                      type="button"
                    >
                      {showCurrentPassword ? <EyeOff size={16} strokeWidth={2.2} /> : <Eye size={16} strokeWidth={2.2} />}
                    </button>
                  </div>
                </div>
              </label>

              <label
                className={`auth-field login-design__field${newPassword ? ' is-filled' : ''}`}
                htmlFor="new-password"
              >
                <span><span className="login-design__required">*</span>New Password</span>
                <div className="auth-password-row login-design__input-row">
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

                  <div className="login-design__password-tools">
                    <Lock className="login-design__input-icon login-design__input-icon--soft" size={16} strokeWidth={2.2} />
                    <button
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      className="auth-password-toggle login-design__password-toggle"
                      onClick={() => setShowNewPassword((value) => !value)}
                      type="button"
                    >
                      {showNewPassword ? <EyeOff size={16} strokeWidth={2.2} /> : <Eye size={16} strokeWidth={2.2} />}
                    </button>
                  </div>
                </div>
              </label>

              <label
                className={`auth-field login-design__field${confirmPassword ? ' is-filled' : ''}`}
                htmlFor="confirm-password"
              >
                <span><span className="login-design__required">*</span>Confirm New Password</span>
                <div className="auth-password-row login-design__input-row">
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

                  <div className="login-design__password-tools">
                    <Lock className="login-design__input-icon login-design__input-icon--soft" size={16} strokeWidth={2.2} />
                    <button
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="auth-password-toggle login-design__password-toggle"
                      onClick={() => setShowConfirmPassword((value) => !value)}
                      type="button"
                    >
                      {showConfirmPassword ? <EyeOff size={16} strokeWidth={2.2} /> : <Eye size={16} strokeWidth={2.2} />}
                    </button>
                  </div>
                </div>
              </label>

              {newPassword ? (
                <div className="force-pw-requirements login-design__requirements">
                  <p className="force-pw-requirements-title">Password requirements:</p>
                  <ul className="force-pw-requirements-list">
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

              <button className="auth-submit login-design__submit" disabled={isSubmitting} type="submit">
                {isSubmitting ? 'Changing password...' : 'Change Password & Continue'}
              </button>

              <button
                className="force-pw-cancel login-design__secondary-action"
                disabled={isSubmitting}
                onClick={onCancel}
                type="button"
              >
                Back to Login
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
