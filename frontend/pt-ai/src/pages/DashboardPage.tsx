import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ActivityChart from "../components/dashboard/ActivityChart";
import AiTrainerCard from "../components/dashboard/AiTrainerCard";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import KpiCard from "../components/dashboard/KpiCard";
import UpcomingSchedule from "../components/dashboard/UpcomingSchedule";
import WorkoutCard from "../components/dashboard/WorkoutCard";
import { dashboardMockData } from "../data/dashboard.mock";
import type { WorkoutExercise } from "../types/dashboard";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

export default function DashboardPage() {
  const navigate = useNavigate();
  const workoutRef = useRef<HTMLDivElement>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exercises, setExercises] = useState(dashboardMockData.workout.exercises);
  const [workoutNotice, setWorkoutNotice] = useState("");
  const [pageNotice, setPageNotice] = useState("");

  function toggleExercise(exerciseId: string) {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? { ...exercise, completed: !exercise.completed }
          : exercise,
      ),
    );
    setWorkoutNotice("");
  }

  function modifyWorkout() {
    setExercises((current) =>
      current.map((exercise): WorkoutExercise =>
        exercise.id === "bench-press"
          ? { ...exercise, target: "62.5 kg" }
          : exercise,
      ),
    );
    setWorkoutNotice("AI suggested 62.5 kg for your final bench set.");
  }

  function handleSignOut() {
    sessionStorage.removeItem("pulseai.user");
    navigate("/", { replace: true });
  }

  function handleStartWorkout() {
    workoutRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setPageNotice("Your workout is ready. Check off each exercise as you go.");
  }

  function handleNavigation(label: string) {
    if (label !== "Dashboard") {
      setPageNotice(`${label} will be available in a future update.`);
    }
  }

  const today = dateFormatter.format(new Date());
  const dateRange = "Nov 9 – 15";

  return (
    <div className={`dashboard-shell${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
      <DashboardSidebar
        collapsed={sidebarCollapsed}
        integrations={dashboardMockData.integrations}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectNav={handleNavigation}
        onSignOut={handleSignOut}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        user={dashboardMockData.user}
      />

      <main className="dashboard-main">
        <DashboardHeader
          date={today}
          onMenuClick={() => setMobileMenuOpen(true)}
          onStartWorkout={handleStartWorkout}
          user={dashboardMockData.user}
        />

        {pageNotice && (
          <div className="dashboard-notice" role="status">
            <span>{pageNotice}</span>
            <button
              aria-label="Dismiss message"
              onClick={() => setPageNotice("")}
              type="button"
            >
              ×
            </button>
          </div>
        )}

        <section className="kpi-grid" aria-label="Today's progress">
          {dashboardMockData.metrics.map((metric) => (
            <KpiCard key={metric.id} metric={metric} />
          ))}
        </section>

        <div className="dashboard-content-grid">
          <div ref={workoutRef}>
            <WorkoutCard
              exercises={exercises}
              notice={workoutNotice}
              onModify={modifyWorkout}
              onToggleExercise={toggleExercise}
              workout={dashboardMockData.workout}
            />
          </div>
          <AiTrainerCard insights={dashboardMockData.insights} />
        </div>

        <div className="dashboard-bottom-grid">
          <ActivityChart
            activity={dashboardMockData.activity}
            dateRange={dateRange}
          />
          <UpcomingSchedule
            items={dashboardMockData.schedule}
            onViewAll={() =>
              setPageNotice("Your full training schedule will be available soon.")
            }
          />
        </div>
      </main>
    </div>
  );
}
