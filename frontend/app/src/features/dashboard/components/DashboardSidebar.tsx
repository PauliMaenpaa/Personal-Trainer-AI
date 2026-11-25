import { useState } from "react";
import {
  LuBookOpen,
  LuChartNoAxesCombined,
  LuChevronDown,
  LuChevronRight,
  LuDumbbell,
  LuLayoutDashboard,
  LuLink2,
  LuMessageCircle,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuSettings,
  LuUtensils,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import type { AuthUser } from "../../../types/auth";

interface DashboardSidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  integrations: {
    providers: string[];
    syncStatus: string;
  };
  user: AuthUser;
  onCloseMobile: () => void;
  onSelectNav: (label: string) => void;
  onSignOut: () => void;
  onToggleCollapsed: () => void;
}

const navigationItems: Array<{ label: string; icon: IconType }> = [
  { label: "Dashboard", icon: LuLayoutDashboard },
  { label: "AI Coach Chat", icon: LuMessageCircle },
  { label: "Workout Plan", icon: LuDumbbell },
  { label: "Nutrition & Macros", icon: LuUtensils },
  { label: "Exercise Library", icon: LuBookOpen },
  { label: "Progress Analytics", icon: LuChartNoAxesCombined },
];

export default function DashboardSidebar({
  collapsed,
  mobileOpen,
  integrations,
  user,
  onCloseMobile,
  onSelectNav,
  onSignOut,
  onToggleCollapsed,
}: DashboardSidebarProps) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation menu"
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          type="button"
        />
      )}
      <aside
        className={`dashboard-sidebar${collapsed ? " is-collapsed" : ""}${mobileOpen ? " is-mobile-open" : ""}`}
        aria-label="Main sidebar"
      >
        <div className="sidebar-brand">
          <span className="sidebar-brand-mark" aria-hidden="true">
            <LuDumbbell size={22} />
          </span>
          <span className="sidebar-brand-name">PulseAI</span>
          <button
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="sidebar-collapse-button"
            onClick={onToggleCollapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            type="button"
          >
            {collapsed ? <LuPanelLeftOpen size={17} /> : <LuPanelLeftClose size={17} />}
          </button>
          <button
            aria-label="Close navigation menu"
            className="sidebar-mobile-close"
            onClick={onCloseMobile}
            type="button"
          >
            <LuChevronDown size={18} />
          </button>
        </div>

        <nav className="dashboard-navigation" aria-label="Workspace">
          <p className="sidebar-section-label">Workspace</p>
          {navigationItems.map(({ label, icon: Icon }) => (
            <button
              aria-current={label === "Dashboard" ? "page" : undefined}
              aria-label={label}
              className={`dashboard-nav-item${label === "Dashboard" ? " is-active" : ""}`}
              key={label}
              onClick={() => {
                onSelectNav(label);
                onCloseMobile();
              }}
              title={collapsed ? label : undefined}
              type="button"
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-utilities">
          <section className="integration-card" aria-label="Connected integrations">
            <div className="integration-heading">
              <LuLink2 size={16} aria-hidden="true" />
              <span>Integrations</span>
            </div>
            <p>{integrations.providers.join(" · ")}</p>
            <div className="integration-status">
              <span aria-hidden="true" />
              {integrations.syncStatus}
            </div>
          </section>

          <button
            aria-label="Settings"
            className="dashboard-nav-item settings-link"
            onClick={() => onSelectNav("Settings")}
            title={collapsed ? "Settings" : undefined}
            type="button"
          >
            <LuSettings size={18} aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>

        <div className="sidebar-profile">
          {profileMenuOpen && (
            <div className="profile-menu">
              <button onClick={onSignOut} type="button">
                Sign out
              </button>
            </div>
          )}
          <button
            aria-expanded={profileMenuOpen}
            aria-label={`${user.name}, ${user.email}`}
            className="profile-button"
            onClick={() => setProfileMenuOpen((open) => !open)}
            title={collapsed ? `${user.name} · ${user.email}` : undefined}
            type="button"
          >
            <span className="profile-avatar" aria-hidden="true">
              {user.name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <span className="profile-details">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </span>
            <LuChevronRight className="profile-chevron" size={16} aria-hidden="true" />
          </button>
        </div>
      </aside>
    </>
  );
}
