import { useLocation, useNavigate } from "react-router-dom";
import {
  LuBookOpen,
  LuChartNoAxesCombined,
  LuChevronDown,
  LuChevronRight,
  LuDumbbell,
  LuLayoutDashboard,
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
  user: AuthUser;
  onCloseMobile: () => void;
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

const navigationRoutes: Record<string, string> = {
  Dashboard: "/dashboard",
  "AI Coach Chat": "/dashboard/chat",
  "Workout Plan": "/dashboard/workout-plan",
  "Nutrition & Macros": "/dashboard/nutrition",
  "Exercise Library": "/dashboard/exercise-library",
  "My Profile": "/dashboard/profile",
  Settings: "/dashboard/settings",
  "Progress Analytics": "/dashboard/analytics",
};

export default function DashboardSidebar({
  collapsed,
  mobileOpen,
  user,
  onCloseMobile,
  onToggleCollapsed,
}: DashboardSidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const activeNavigationItem =
    Object.entries(navigationRoutes).find(([, route]) => route === pathname)?.[0] ??
    "Dashboard";

  function navigateTo(label: string) {
    const destination = navigationRoutes[label];
    if (destination && destination !== pathname) {
      navigate(destination);
    }
    onCloseMobile();
  }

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
              aria-current={label === activeNavigationItem ? "page" : undefined}
              aria-label={label}
              className={`dashboard-nav-item${label === activeNavigationItem ? " is-active" : ""}`}
              key={label}
              onClick={() => navigateTo(label)}
              title={collapsed ? label : undefined}
              type="button"
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-utilities">
          <button
            aria-label="Settings"
            aria-current={pathname === "/dashboard/settings" ? "page" : undefined}
            className={`dashboard-nav-item settings-link${pathname === "/dashboard/settings" ? " is-active" : ""}`}
            onClick={() => navigateTo("Settings")}
            title={collapsed ? "Settings" : undefined}
            type="button"
          >
            <LuSettings size={18} aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>

        <div className="sidebar-profile">
          <button
            aria-current={pathname === "/dashboard/profile" ? "page" : undefined}
            aria-label={`${user.name}, ${user.email}`}
            className={`profile-button${pathname === "/dashboard/profile" ? " is-active" : ""}`}
            onClick={() => navigateTo("My Profile")}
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
