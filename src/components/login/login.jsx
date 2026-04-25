import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import ForgotPasswordModal from './forgotpassword';
import { api } from '../../services/api';
import { getStoredSystemSettings, storeSystemSettings } from '../../utils/systemSettings';

function createCaptchaChallenge() {
  const leftNumber = Math.floor(Math.random() * 28) + 1;
  const rightNumber = Math.floor(Math.random() * 9) + 1;

  return {
    answer: leftNumber + rightNumber,
    leftNumber,
    rightNumber,
  };
}

function getCaptchaStatus(rawAnswer, challenge, hasError) {
  const answer = rawAnswer.trim();

  if (!answer) {
    return 'idle';
  }

  if (hasError) {
    return 'incorrect';
  }

  const expectedAnswer = String(challenge.answer);

  if (answer === expectedAnswer) {
    return 'correct';
  }

  if (expectedAnswer.startsWith(answer)) {
    return 'typing';
  }

  return 'incorrect';
}

export default function LoginPage({ error, isSubmitting, onLogin }) {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [isCaptchaEnabled, setIsCaptchaEnabled] = useState(
    () => getStoredSystemSettings().math_captcha_enabled === 1,
  );
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [captchaChallenge, setCaptchaChallenge] = useState(createCaptchaChallenge);
  const [showPassword, setShowPassword] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  const logoImage = `${process.env.PUBLIC_URL}/MGB-logo.png`;
  const backgroundImage = `${process.env.PUBLIC_URL}/Background.jpg`;
  const backgroundStyle = {
    backgroundImage: `url(${backgroundImage})`,
  };
  const suggestedResetEmail = formData.username.includes('@') ? formData.username.trim() : '';
  const captchaStatus = getCaptchaStatus(captchaAnswer, captchaChallenge, Boolean(captchaError));

  useEffect(() => {
    let isMounted = true;

    const loadCaptchaSetting = async () => {
      try {
        const response = await api.get('/login.php');
        const nextSettings = storeSystemSettings({
          ...getStoredSystemSettings(),
          ...(response.data?.settings ?? {}),
        });

        if (isMounted) {
          setIsCaptchaEnabled(nextSettings.math_captcha_enabled === 1);
        }
      } catch (loadError) {
        if (isMounted) {
          setIsCaptchaEnabled(getStoredSystemSettings().math_captcha_enabled === 1);
        }
      }
    };

    loadCaptchaSetting();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isCaptchaEnabled) {
      setCaptchaAnswer('');
      setCaptchaError('');
    }
  }, [isCaptchaEnabled]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  };

  const refreshCaptcha = () => {
    setCaptchaAnswer('');
    setCaptchaChallenge(createCaptchaChallenge());
    setCaptchaError('');
  };

  const handleCaptchaChange = (event) => {
    setCaptchaAnswer(event.target.value.replace(/\D/g, ''));
    setCaptchaError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isCaptchaEnabled && Number.parseInt(captchaAnswer, 10) !== captchaChallenge.answer) {
      setCaptchaError('Incorrect captcha answer. Please try again.');
      return;
    }

    setCaptchaError('');
    await onLogin(formData);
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
              <h2>Sign In</h2>
              <p>Please login to your account.</p>
            </div>
          </div>

          <form className="auth-form login-template__form" onSubmit={handleSubmit}>
            <label
              className={`auth-field login-template__field${formData.username.trim() ? ' is-filled' : ''}`}
              htmlFor="username"
            >
              <span>Username</span>
              <div className="login-template__input-shell">
                <input
                  autoComplete="username"
                  id="username"
                  name="username"
                  onChange={handleChange}
                  placeholder="Enter your username"
                  required
                  value={formData.username}
                />
              </div>
            </label>

            <label
              className={`auth-field login-template__field${formData.password ? ' is-filled' : ''}`}
              htmlFor="password"
            >
              <span>Password</span>
              <div className="auth-password-row login-template__password-row">
                <input
                  autoComplete="current-password"
                  id="password"
                  name="password"
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                />

                <button
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="auth-password-toggle login-template__password-toggle"
                  onClick={() => setShowPassword((currentValue) => !currentValue)}
                  type="button"
                >
                  {showPassword ? <EyeOff size={16} strokeWidth={2.2} /> : <Eye size={16} strokeWidth={2.2} />}
                </button>
              </div>
            </label>

            {isCaptchaEnabled ? (
              <div className="auth-captcha login-template__captcha">
                <span className="auth-captcha-label login-template__captcha-label">
                  Verification check
                </span>
                <div
                  className={`auth-captcha-row login-template__captcha-row${captchaStatus === 'correct'
                    ? ' is-correct'
                    : captchaStatus === 'incorrect'
                      ? ' is-incorrect'
                      : ''
                  }`}
                >
                  <div className="auth-captcha-box">{captchaChallenge.leftNumber}</div>
                  <span className="auth-captcha-symbol">+</span>
                  <div className="auth-captcha-box">{captchaChallenge.rightNumber}</div>
                  <span className="auth-captcha-symbol">=</span>
                  <input
                    aria-invalid={captchaStatus === 'incorrect' || Boolean(captchaError)}
                    aria-label="Captcha answer"
                    className="auth-captcha-input"
                    inputMode="numeric"
                    onChange={handleCaptchaChange}
                    placeholder="Answer"
                    required
                    value={captchaAnswer}
                  />
                  <button
                    aria-label="Refresh captcha"
                    className="auth-captcha-refresh"
                    onClick={refreshCaptcha}
                    type="button"
                  >
                    <RefreshCw size={15} strokeWidth={2.25} />
                  </button>
                </div>
              </div>
            ) : null}

            {captchaError ? <p className="auth-error">{captchaError}</p> : null}
            {!captchaError && error ? <p className="auth-error">{error}</p> : null}

            <button className="auth-submit login-template__submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Signing in...' : 'Login'}
            </button>

            <button
              className="auth-inline-link login-template__forgot"
              onClick={() => setIsForgotPasswordOpen(true)}
              type="button"
            >
              Forgot Password?
            </button>
          </form>
        </div>
      </section>

      <ForgotPasswordModal
        defaultEmail={suggestedResetEmail}
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        onPasswordReset={(email) => {
          setFormData((currentData) => ({
            ...currentData,
            password: '',
            username: email,
          }));
          refreshCaptcha();
          setShowPassword(false);
        }}
      />
    </main>
  );
}
