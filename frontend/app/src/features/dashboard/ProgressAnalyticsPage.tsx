import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { LuChartNoAxesCombined, LuMenu } from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import { dashboardMockData } from "../../data/dashboard.mock";
import { getAuthUser } from "../auth/session";

export default function ProgressAnalyticsPage() {
  const navigate = useNavigate();
  const user = getAuthUser();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
      Settings: "/dashboard/settings",
    };
    const destination = destinations[label];
    if (destination) navigate(destination);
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

      <main className="dashboard-main progress-analytics-main">
        <header className="progress-analytics-header">
          <div className="progress-analytics-title">
            <button
              aria-label="Open navigation menu"
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              type="button"
            >
              <LuMenu size={18} />
            </button>
            <div>
              <h1>Progress Analytics</h1>
              <p>Track your training trends, milestones, and personal records.</p>
            </div>
          </div>
        </header>

        <section aria-labelledby="analytics-coming-soon-title" className="analytics-coming-soon">
          <span className="analytics-coming-soon-icon" aria-hidden="true">
            <LuChartNoAxesCombined size={22} />
          </span>
          <h2 id="analytics-coming-soon-title">Progress insights are coming soon</h2>
          <p>
            Your training history and progress charts will appear here when analytics are
            available.
          </p>
        </section>
      </main>
    </div>
  );
}
