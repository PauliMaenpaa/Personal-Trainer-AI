import { useEffect, useState, type FormEvent } from "react";
import {
  LuArrowRight,
  LuCheck,
  LuDumbbell,
  LuEye,
  LuEyeOff,
  LuLockKeyhole,
  LuSparkles,
} from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import { loginAccount, registerAccount } from "../../api/auth";
import { checkBackendHealth } from "../../api/health";
import { saveAuthSession } from "./session";
import type { AuthFieldErrors, AuthFormValues, AuthMode } from "../../types/auth";

const initialForm: AuthFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  inviteCode: "",
  rememberMe: true,
};

function BrandLockup({ mobile = false }: { mobile?: boolean }) {
  return (
    <div className={`brand-lockup${mobile ? " mobile-brand" : ""}`}>
      <span className="brand-mark" aria-hidden="true">
        <LuDumbbell size={24} strokeWidth={2.2} />
      </span>
      <span>PulseAI</span>
    </div>
  );
}

function validateForm(values: AuthFormValues, mode: AuthMode): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  const email = values.email.trim();

  if (mode === "create-account" && !values.firstName.trim()) {
    errors.firstName = "Enter your first name.";
  }
  if (mode === "create-account" && !values.lastName.trim()) {
    errors.lastName = "Enter your last name.";
  }
  if (mode === "create-account" && !values.inviteCode.trim()) {
    errors.inviteCode = "Enter your team code.";
  }
  if (!email) {
    errors.email = "Enter your email address.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!values.password) {
    errors.password = "Enter your password.";
  } else if (values.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  }

  return errors;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"status" | "error">("status");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [backendStatus, setBackendStatus] = useState<{
    state: "checking" | "connected" | "unavailable";
    detail?: string;
  }>({ state: "checking" });

  useEffect(() => {
    let active = true;

    checkBackendHealth()
      .then(() => {
        if (active) {
          setBackendStatus({ state: "connected" });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setBackendStatus({
            state: "unavailable",
            detail:
              error instanceof Error ? error.message : "Unknown connection error.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function updateForm<K extends keyof AuthFormValues>(
    key: K,
    value: AuthFormValues[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setMessage("");
    setMessageType("status");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateForm(form, mode);
    setErrors(nextErrors);
    setMessage("");
    setMessageType("status");

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const session =
        mode === "create-account"
          ? await registerAccount(form)
          : await loginAccount(form.email, form.password);
      saveAuthSession(session);
      navigate("/dashboard");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : isCreateAccount
            ? "Could not create account."
            : "Could not sign in.",
      );
      setMessageType("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrors({});
    setMessage("");
    setMessageType("status");
  }

  const isCreateAccount = mode === "create-account";

  return (
    <main className="login-page">
      <section className="login-story" aria-label="About PulseAI">
        <BrandLockup />

        <div className="story-content">
          <p className="eyebrow">
            <LuSparkles size={14} aria-hidden="true" />
            Personal training. Reimagined.
          </p>
          <h1>
            Your potential.
            <br />A smarter plan.
          </h1>
          <p className="story-description">
            Smarter workouts, adaptive nutrition, and real-time coaching.
          </p>

          <div className="progress-preview" aria-label="Weekly training progress preview">
            <div className="preview-heading">
              <div>
                <strong>A little stronger, every week.</strong>
                <span>Your plan adapts as you do.</span>
              </div>
              <span className="preview-check" aria-hidden="true">
                <LuCheck size={16} />
              </span>
            </div>
            <div className="preview-bars" aria-hidden="true">
              {Array.from({ length: 7 }, (_, index) => (
                <span key={index} />
              ))}
            </div>
            <div className="preview-footer">
              <span>Built around you</span>
              <span>Adaptive by design</span>
            </div>
          </div>
        </div>

        <footer className="story-footer">
          <span>One coach. Your goals. Every day.</span>
          <span>© 2026 PulseAI</span>
        </footer>
      </section>

      <section className="auth-panel" aria-label="Account access">
        <BrandLockup mobile />

        <div className="auth-card">
          <h2>{isCreateAccount ? "Create your account" : "Welcome back"}</h2>
          <p className="auth-subtitle">
            {isCreateAccount
              ? "Start building a plan that adapts to you."
              : "Your next chapter starts with a sign in."}
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {isCreateAccount && (
              <>
                <div className="field">
                  <label htmlFor="first-name">First name</label>
                  <input
                    autoComplete="given-name"
                    id="first-name"
                    name="first_name"
                    value={form.firstName}
                    onChange={(event) =>
                      updateForm("firstName", event.target.value)
                    }
                    aria-invalid={Boolean(errors.firstName)}
                    aria-describedby={
                      errors.firstName ? "first-name-error" : undefined
                    }
                    placeholder="Alex"
                  />
                  {errors.firstName && (
                    <p className="field-error" id="first-name-error" role="alert">
                      {errors.firstName}
                    </p>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="last-name">Last name</label>
                  <input
                    autoComplete="family-name"
                    id="last-name"
                    name="last_name"
                    value={form.lastName}
                    onChange={(event) =>
                      updateForm("lastName", event.target.value)
                    }
                    aria-invalid={Boolean(errors.lastName)}
                    aria-describedby={
                      errors.lastName ? "last-name-error" : undefined
                    }
                    placeholder="Morgan"
                  />
                  {errors.lastName && (
                    <p className="field-error" id="last-name-error" role="alert">
                      {errors.lastName}
                    </p>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="invite-code">Team code</label>
                  <input
                    autoComplete="off"
                    id="invite-code"
                    name="inviteCode"
                    value={form.inviteCode}
                    onChange={(event) =>
                      updateForm("inviteCode", event.target.value)
                    }
                    aria-invalid={Boolean(errors.inviteCode)}
                    aria-describedby={
                      errors.inviteCode ? "invite-code-error" : undefined
                    }
                    placeholder="Enter your team code"
                  />
                  {errors.inviteCode && (
                    <p className="field-error" id="invite-code-error" role="alert">
                      {errors.inviteCode}
                    </p>
                  )}
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                autoComplete="email"
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={(event) => updateForm("email", event.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
                placeholder="alex@example.com"
              />
              {errors.email && (
                <p className="field-error" id="email-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="password-input">
                <input
                  autoComplete={
                    isCreateAccount ? "new-password" : "current-password"
                  }
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(event) => updateForm("password", event.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <LuEyeOff size={16} aria-hidden="true" />
                  ) : (
                    <LuEye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="field-error" id="password-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            {!isCreateAccount && (
              <div className="form-options">
                <label className="remember-option" htmlFor="remember-me">
                  <input
                    checked={form.rememberMe}
                    id="remember-me"
                    name="remember-me"
                    onChange={(event) =>
                      updateForm("rememberMe", event.target.checked)
                    }
                    type="checkbox"
                  />
                  Remember me
                </label>
                <button
                  className="text-button"
                  onClick={() =>
                    setMessage("Password reset will be available soon.")
                  }
                  type="button"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button className="primary-button" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? isCreateAccount
                  ? "Creating account..."
                  : "Signing in..."
                : isCreateAccount
                  ? "Create account"
                  : "Sign In"}
              <LuArrowRight size={15} aria-hidden="true" />
            </button>

            {!isCreateAccount && (
              <>
                <div className="divider" aria-hidden="true">
                  <span>or</span>
                </div>
                <button
                  className="google-button"
                  onClick={() =>
                    setMessage("Google sign-in is not connected in this demo.")
                  }
                  type="button"
                >
                  <span className="google-g" aria-hidden="true">
                    G
                  </span>
                  Continue with Google
                </button>
              </>
            )}

            {message && (
              <p
                className={`auth-message${messageType === "error" ? " auth-message-error" : ""}`}
                role={messageType === "error" ? "alert" : "status"}
              >
                {message}
              </p>
            )}

            <p className="account-prompt">
              {isCreateAccount ? "Already have an account?" : "New to PulseAI?"}
              <button
                className="text-button"
                onClick={() =>
                  changeMode(isCreateAccount ? "sign-in" : "create-account")
                }
                type="button"
              >
                {isCreateAccount ? "Sign in" : "Create an account"}
              </button>
            </p>
          </form>
        </div>

        <div className="security-note">
          <LuLockKeyhole size={12} aria-hidden="true" />
          Your health data stays private and secure.
        </div>
        <p
          className={`api-status api-status-${backendStatus.state}`}
          role="status"
          aria-live="polite"
        >
          Backend:{" "}
          {backendStatus.state === "checking"
            ? "checking connection..."
            : backendStatus.state === "connected"
              ? "connected"
              : `unavailable${backendStatus.detail ? ` - ${backendStatus.detail}` : ""}`}
        </p>
      </section>
    </main>
  );
}
