import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, RefreshCw, ShieldCheck } from 'lucide-react';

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
    <main className="auth-shell login-design login-design--two-factor">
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

          <div className="login-design__card">
            <div className="login-design__card-header login-design__card-header--force-password">
              <div className="login-design__force-icon-shell">
                <ShieldCheck size={28} strokeWidth={1.9} />
              </div>
              <h2>Two-Factor Authentication</h2>
              <p>
                Enter the 6-digit code sent to{' '}
                <span className="login-design__otp-email">{maskedEmail}</span>.
                {' '}
                The code expires in about {expiryMinutes} minutes.
              </p>
            </div>

            <form className="auth-form login-design__form" onSubmit={handleSubmit}>
              <label
                className={`auth-field login-design__field${code ? ' is-filled' : ''}`}
                htmlFor="two-factor-code"
              >
                <span><span className="login-design__required">*</span>Verification Code</span>
                <div className="login-design__input-row">
                  <KeyRound className="login-design__input-icon" size={16} strokeWidth={2.2} />
                  <input
                    autoComplete="one-time-code"
                    className="login-design__otp-input"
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

              <button className="auth-submit login-design__submit" disabled={isSubmitting} type="submit">
                {isSubmitting ? 'Verifying...' : 'Verify & Continue'}
              </button>

              <button
                className="login-design__secondary-action"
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
                className="auth-inline-link login-design__forgot login-design__otp-back"
                disabled={isSubmitting || isResending}
                onClick={onBack}
                type="button"
              >
                <ArrowLeft size={16} strokeWidth={2.2} />
                <span>Back to Login</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
