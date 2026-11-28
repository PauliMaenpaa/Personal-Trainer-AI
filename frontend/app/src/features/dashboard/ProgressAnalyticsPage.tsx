import { useState } from "react";
import { LuChartNoAxesCombined, LuMenu } from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import { useAuthUser } from "../auth/RequireAuth";

export default function ProgressAnalyticsPage() {
  const user = useAuthUser();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className={`dashboard-shell${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
      <DashboardSidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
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
