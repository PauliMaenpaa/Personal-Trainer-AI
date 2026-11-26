import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { LuMenu } from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import { dashboardMockData } from "../../data/dashboard.mock";
import { getAuthUser } from "../auth/session";

type BasicInformation = {
  firstName: string;
  lastName: string;
  email: string;
  age: string;
  height: string;
  weight: string;
};

type PasswordFields = {
  current: string;
  next: string;
  confirm: string;
};

const emptyPasswordFields: PasswordFields = {
  current: "",
  next: "",
  confirm: "",
};

export default function SettingsPage() {
  const navigate = useNavigate();
  const user = getAuthUser();
  const nameParts = user?.name.trim().split(/\s+/) ?? [];
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [information, setInformation] = useState<BasicInformation>({
    firstName: nameParts[0] ?? "",
    lastName: nameParts.slice(1).join(" "),
    email: user?.email ?? "",
    age: "28 years",
    height: "178 cm",
    weight: "78 kg",
  });
  const [passwordFields, setPasswordFields] = useState(emptyPasswordFields);
  const [informationMessage, setInformationMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  if (!user) {
    return <Navigate to="/" replace />;
  }

  function handleNavigation(label: string) {
    const destinations: Record<string, string> = {
      Dashboard: "/dashboard",
      "AI Coach Chat": "/dashboard/chat",
      "Workout Plan": "/dashboard/workout-plan",
      "Nutrition & Macros": "/dashboard/nutrition",
      "Exercise Library": "/dashboard/exercise-library",
      "My Profile": "/dashboard/profile",
      "Progress Analytics": "/dashboard/analytics",
    };
    const destination = destinations[label];
    if (destination) navigate(destination);
  }

  function updateInformation<K extends keyof BasicInformation>(
    key: K,
    value: BasicInformation[K],
  ) {
    setInformation((current) => ({ ...current, [key]: value }));
    setInformationMessage("");
  }

  function saveInformation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInformationMessage(
      "Basic information is editable in this demo but isn't saved to the server yet.",
    );
  }

  function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");

    if (passwordFields.next.length < 12) {
      setPasswordMessage("Use at least 12 characters for your new password.");
      return;
    }

    if (
      !/[A-Za-z]/.test(passwordFields.next) ||
      !/\d/.test(passwordFields.next) ||
      !/[^A-Za-z0-9]/.test(passwordFields.next)
    ) {
      setPasswordMessage(
        "Include at least one letter, one number, and one symbol.",
      );
      return;
    }

    if (passwordFields.next !== passwordFields.confirm) {
      setPasswordMessage("The new password and confirmation do not match.");
      return;
    }

    setPasswordFields(emptyPasswordFields);
    setPasswordMessage(
      "Password changes aren't connected to the backend yet. Your password has not been changed.",
    );
  }

  return (
    <div className={`dashboard-shell${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
      <DashboardSidebar
        collapsed={sidebarCollapsed}
        integrations={dashboardMockData.integrations}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectNav={handleNavigation}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        user={user}
      />

      <main className="dashboard-main settings-page-main">
        <header className="settings-page-header">
          <div className="settings-page-title">
            <button
              aria-label="Open navigation menu"
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              type="button"
            >
              <LuMenu size={18} />
            </button>
            <div>
              <h1>Settings</h1>
              <p>Update your basic information and password.</p>
            </div>
          </div>
          <div className="settings-header-actions">
            <button className="settings-save-button" form="basic-information-form" type="submit">
              Save changes
            </button>
          </div>
        </header>

        {informationMessage && (
          <p className="settings-information-message" role="status">
            {informationMessage}
          </p>
        )}

        <section aria-labelledby="basic-information-heading" className="settings-card">
          <header className="settings-card-heading">
            <h2 id="basic-information-heading">Basic information</h2>
            <p>Keep your personal details and body measurements up to date.</p>
          </header>

          <form id="basic-information-form" onSubmit={saveInformation}>
            <div className="settings-basic-grid">
              <label>
                <span>First name</span>
                <input
                  autoComplete="given-name"
                  onChange={(event) => updateInformation("firstName", event.target.value)}
                  required
                  value={information.firstName}
                />
              </label>
              <label>
                <span>Last name</span>
                <input
                  autoComplete="family-name"
                  onChange={(event) => updateInformation("lastName", event.target.value)}
                  required
                  value={information.lastName}
                />
              </label>
              <label>
                <span>Email address</span>
                <input
                  autoComplete="email"
                  onChange={(event) => updateInformation("email", event.target.value)}
                  required
                  type="email"
                  value={information.email}
                />
              </label>
              <label>
                <span>Age</span>
                <input
                  onChange={(event) => updateInformation("age", event.target.value)}
                  value={information.age}
                />
              </label>
              <label>
                <span>Height</span>
                <input
                  onChange={(event) => updateInformation("height", event.target.value)}
                  value={information.height}
                />
              </label>
              <label>
                <span>Current weight</span>
                <input
                  onChange={(event) => updateInformation("weight", event.target.value)}
                  value={information.weight}
                />
              </label>
            </div>
          </form>
          <p className="settings-measurement-note">
            Your height and weight help your coach personalize your training and nutrition.
          </p>
        </section>

        <section aria-labelledby="change-password-heading" className="settings-card password-settings-card">
          <header className="settings-card-heading">
            <h2 id="change-password-heading">Change password</h2>
            <p>Choose a strong, unique password to keep your account secure.</p>
          </header>

          <form className="password-settings-form" onSubmit={updatePassword}>
            <div className="settings-password-grid">
              <label>
                <span>Current password</span>
                <input
                  autoComplete="current-password"
                  onChange={(event) => setPasswordFields((current) => ({ ...current, current: event.target.value }))}
                  placeholder="Enter current password"
                  required
                  type="password"
                  value={passwordFields.current}
                />
              </label>
              <label>
                <span>New password</span>
                <input
                  autoComplete="new-password"
                  onChange={(event) => setPasswordFields((current) => ({ ...current, next: event.target.value }))}
                  placeholder="Enter new password"
                  required
                  type="password"
                  value={passwordFields.next}
                />
              </label>
              <label>
                <span>Confirm new password</span>
                <input
                  autoComplete="new-password"
                  onChange={(event) => setPasswordFields((current) => ({ ...current, confirm: event.target.value }))}
                  placeholder="Repeat new password"
                  required
                  type="password"
                  value={passwordFields.confirm}
                />
              </label>
            </div>
            <p className="settings-password-hint">
              Use at least 12 characters, including a mix of letters, numbers and symbols.
            </p>
            {passwordMessage && (
              <p className="settings-password-message is-error" role="alert">
                {passwordMessage}
              </p>
            )}
            <div className="settings-password-actions">
              <button className="settings-password-button" type="submit">
                Update password
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
