import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { LuCamera, LuMenu, LuSparkles } from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import { dashboardMockData } from "../../data/dashboard.mock";
import { clearAuthSession, getAuthUser } from "../auth/session";

type ProfileDetails = {
  firstName: string;
  lastName: string;
  email: string;
  location: string;
  age: string;
  height: string;
  weight: string;
  language: string;
};

export default function MyProfilePage() {
  const navigate = useNavigate();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const user = getAuthUser();
  const nameParts = user?.name.trim().split(/\s+/) ?? [];
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileDetails>({
    firstName: nameParts[0] ?? "",
    lastName: nameParts.slice(1).join(" "),
    email: user?.email ?? "",
    location: "Helsinki, Finland",
    age: "28 years",
    height: "178 cm",
    weight: "78 kg",
    language: "English",
  });
  const [photoUrl, setPhotoUrl] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!photoUrl) return;
    return () => URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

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
      Settings: "/dashboard/settings",
      "Progress Analytics": "/dashboard/analytics",
    };
    const destination = destinations[label];
    if (destination) navigate(destination);
  }

  function handleSignOut() {
    clearAuthSession();
    navigate("/", { replace: true });
  }

  function updateProfile<K extends keyof ProfileDetails>(
    key: K,
    value: ProfileDetails[K],
  ) {
    setProfile((current) => ({ ...current, [key]: value }));
    setMessage("");
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("Profile changes saved for this session.");
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Choose an image file for your profile photo.");
      return;
    }

    setPhotoUrl(URL.createObjectURL(file));
    setMessage("Photo preview updated for this session.");
  }

  const avatarText = `${profile.firstName[0] ?? ""}${profile.lastName[0] ?? ""}`.toUpperCase();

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

      <main className="dashboard-main profile-page-main">
        <header className="profile-page-header">
          <div className="profile-page-title">
            <button
              aria-label="Open navigation menu"
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              type="button"
            >
              <LuMenu size={18} />
            </button>
            <div>
              <h1>My Profile</h1>
              <p>Your personal details and goals in one place.</p>
            </div>
          </div>
          <div className="profile-page-actions">
            <button className="profile-sign-out" onClick={handleSignOut} type="button">
              Sign out
            </button>
            <button className="profile-save-button" form="profile-details-form" type="submit">
              Save changes
            </button>
          </div>
        </header>

        {message && (
          <p className="profile-save-message" role="status">
            {message}
          </p>
        )}

        <section aria-label="Profile summary" className="profile-summary-card">
          {photoUrl ? (
            <img alt="" className="profile-large-avatar" src={photoUrl} />
          ) : (
            <span aria-hidden="true" className="profile-large-avatar profile-large-avatar-fallback">
              {avatarText}
            </span>
          )}
          <div className="profile-summary-identity">
            <h2>{`${profile.firstName} ${profile.lastName}`.trim()}</h2>
            <p>{profile.email}</p>
            <span>Pro Plan</span>
          </div>
          <div className="profile-summary-actions">
            <p>Your goals. Your pace.</p>
            <input
              accept="image/*"
              className="visually-hidden"
              onChange={handlePhotoChange}
              ref={photoInputRef}
              type="file"
            />
            <button onClick={() => photoInputRef.current?.click()} type="button">
              <LuCamera size={13} aria-hidden="true" />
              Change photo
            </button>
          </div>
        </section>

        <section aria-labelledby="personal-information-title" className="profile-information-card">
          <header>
            <h2 id="personal-information-title">Personal information</h2>
            <p>Keep your details up to date for a more personal coaching experience.</p>
          </header>

          <form id="profile-details-form" onSubmit={saveProfile}>
            <div className="profile-fields-grid">
              <label>
                <span>First name</span>
                <input
                  autoComplete="given-name"
                  onChange={(event) => updateProfile("firstName", event.target.value)}
                  required
                  value={profile.firstName}
                />
              </label>
              <label>
                <span>Last name</span>
                <input
                  autoComplete="family-name"
                  onChange={(event) => updateProfile("lastName", event.target.value)}
                  required
                  value={profile.lastName}
                />
              </label>
              <label>
                <span>Email address</span>
                <input
                  autoComplete="email"
                  onChange={(event) => updateProfile("email", event.target.value)}
                  required
                  type="email"
                  value={profile.email}
                />
              </label>
              <label>
                <span>Location</span>
                <input
                  autoComplete="address-level2"
                  onChange={(event) => updateProfile("location", event.target.value)}
                  value={profile.location}
                />
              </label>
              <label>
                <span>Age</span>
                <input
                  onChange={(event) => updateProfile("age", event.target.value)}
                  value={profile.age}
                />
              </label>
              <label>
                <span>Height</span>
                <input
                  onChange={(event) => updateProfile("height", event.target.value)}
                  value={profile.height}
                />
              </label>
              <label>
                <span>Current weight</span>
                <input
                  onChange={(event) => updateProfile("weight", event.target.value)}
                  value={profile.weight}
                />
              </label>
              <label>
                <span>Preferred language</span>
                <select
                  onChange={(event) => updateProfile("language", event.target.value)}
                  value={profile.language}
                >
                  <option>English</option>
                  <option>Finnish</option>
                  <option>Swedish</option>
                </select>
              </label>
            </div>
          </form>
        </section>

        <section aria-labelledby="profile-goals-title" className="profile-goals-card">
          <header>
            <LuSparkles size={17} aria-hidden="true" />
            <h2 id="profile-goals-title">Your daily &amp; weekly goals</h2>
          </header>
          <div className="profile-goal-grid">
            <article>
              <strong>4 sessions</strong>
              <span>Weekly workouts</span>
            </article>
            <article>
              <strong>2,200 kcal</strong>
              <span>Daily energy target</span>
            </article>
            <article>
              <strong>160 g</strong>
              <span>Daily protein target</span>
            </article>
          </div>
          <p>Your coach adapts recommendations to these goals and your latest activity.</p>
        </section>
      </main>
    </div>
  );
}
