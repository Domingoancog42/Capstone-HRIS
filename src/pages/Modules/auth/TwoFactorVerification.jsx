import React, { useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';

export default function TwoFactorVerification({
  challenge,
  error,
  isResending,
  isSubmitting,
  onBack,
  onResend,
  onVerify,
}) {
  const [code, setCode] = useState('');
  const [resendCountdown, setResendCountdown] = useState(
    () => Math.max(0, Number(challenge?.resend_available_in_seconds ?? 0)),
  );

  const logoImage = `${process.env.PUBLIC_URL}/MGB-logo.png`;
  const backgroundImage = `${process.env.PUBLIC_URL}/Background.jpg`;
  const backgroundStyle = {
    backgroundImage: `url(${backgroundImage})`,
  };
  const maskedEmail = challenge?.email_masked || 'your email address';
  const expiryMinutes = challenge?.expires_in_minutes ?? 10;

  useEffect(() => {
    setCode('');
  }, [challenge?.email_masked, challenge?.expires_at]);

  useEffect(() => {
    setResendCountdown(Math.max(0, Number(challenge?.resend_available_in_seconds ?? 0)));
  }, [challenge?.resend_available_in_seconds]);

  useEffect(() => {
    if (resendCountdown <= 0) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setResendCountdown((currentCountdown) => (
        currentCountdown > 0 ? currentCountdown - 1 : 0
      ));
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [resendCountdown]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onVerify({ code });
  };

  return (
    <main className="auth-shell login-template">
      <section className="login-template__visual">
        <div aria-hidden="true" className="login-template__visual-image" style={backgroundStyle} />
        <div aria-hidden="true" className="login-template__visual-scrim" />
        <div aria-hidden="true" className="login-template__visual-glow" />

        <div className="login-template__visual-copy">
          <p className="login-template__visual-kicker">Mines and Geosciences Bureau</p>
          <h1>Human Resources Information System</h1>
          <span aria-hidden="true" className="login-template__visual-accent" />
          <p className="login-template__visual-meta">
            DENR Region X, Macabalan, Cagayan de Oro City
          </p>
        </div>
      </section>

      <section className="login-template__stage">
        <div aria-hidden="true" className="login-template__stage-image" style={backgroundStyle} />
        <div aria-hidden="true" className="login-template__stage-wash" />

        <div className="login-template__panel">
          <div className="login-template__panel-seal">
            <img alt="MGB logo" className="login-template__panel-logo" src={logoImage} />
          </div>

          <div className="login-template__panel-header">
            <div className="login-template__panel-title">
              <h2>Two-Factor Authentication</h2>
              <p>
                Enter the 6-digit code sent to{' '}
                <span className="login-template__otp-email">{maskedEmail}</span>.
                {' '}
                The code expires in about {expiryMinutes} minutes.
              </p>
            </div>
          </div>

          <form className="auth-form login-template__form" onSubmit={handleSubmit}>
            <label
              className={`auth-field login-template__field${code ? ' is-filled' : ''}`}
              htmlFor="two-factor-code"
            >
              <span>Verification Code</span>
              <div className="login-template__input-shell">
                <input
                  autoComplete="one-time-code"
                  className="login-template__otp-input"
                  id="two-factor-code"
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code"
                  required
                  value={code}
                />
              </div>
            </label>

            {challenge?.message ? <p className="auth-success">{challenge.message}</p> : null}
            {error ? <p className="auth-error">{error}</p> : null}

            <button className="auth-submit login-template__submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <button
              className="login-template__secondary-action"
              disabled={isResending || resendCountdown > 0}
              onClick={onResend}
              type="button"
            >
              {isResending ? (
                'Sending new code...'
              ) : resendCountdown > 0 ? (
                `Resend code in ${resendCountdown}s`
              ) : (
                <>
                  <RefreshCw size={16} strokeWidth={2.2} />
                  <span>Resend code</span>
                </>
              )}
            </button>

            <button
              className="auth-inline-link login-template__forgot login-template__otp-back"
              disabled={isSubmitting || isResending}
              onClick={onBack}
              type="button"
            >
              <ArrowLeft size={16} strokeWidth={2.2} />
              <span>Back to Login</span>
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
