import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuCalendarDays,
  LuDumbbell,
  LuFlame,
  LuUtensils,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import { getMealPlans, type SavedMealPlan } from "../../api/mealPlans";
import { getNutritionLogs, getWorkoutLogs, type NutritionLog, type WorkoutLog } from "../../api/tracking";
import { getWorkoutPlans, type SavedWorkoutPlan } from "../../api/workouts";
import AiTrainerCard from "./components/AiTrainerCard";
import DashboardHeader from "./components/DashboardHeader";
import DashboardSidebar from "./components/DashboardSidebar";
import { useAuthUser } from "../auth/RequireAuth";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

const entryDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

type RecentActivity =
  | { id: string; createdAt: string; title: string; detail: string; kind: "workout" }
  | { id: string; createdAt: string; title: string; detail: string; kind: "nutrition" };

function isToday(value: string, today: string): boolean {
  return new Date(value).toLocaleDateString() === today;
}

function isWithinLastSevenDays(value: string, now: Date): boolean {
  const timestamp = new Date(value).getTime();
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  return timestamp >= sevenDaysAgo && timestamp <= now.getTime();
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [nutrition, setNutrition] = useState<NutritionLog[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<SavedWorkoutPlan[]>([]);
  const [mealPlans, setMealPlans] = useState<SavedMealPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const user = useAuthUser();

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage("");

    Promise.all([
      getWorkoutLogs(),
      getNutritionLogs(),
      getWorkoutPlans(),
      getMealPlans(),
    ])
      .then(([savedWorkouts, savedNutrition, savedWorkoutPlans, savedMealPlans]) => {
        if (!active) return;
        setWorkouts(savedWorkouts);
        setNutrition(savedNutrition);
        setWorkoutPlans(savedWorkoutPlans);
        setMealPlans(savedMealPlans);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(
          error instanceof Error ? error.message : "Your saved dashboard data could not be loaded.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  const now = new Date();
  const todayKey = now.toLocaleDateString();
  const weeklyWorkoutEntries = workouts.filter((workout) =>
    isWithinLastSevenDays(workout.created_at, now),
  ).length;
  const caloriesToday = nutrition
    .filter((entry) => isToday(entry.created_at, todayKey))
    .reduce((total, entry) => total + entry.calories, 0);

  const recentActivity = useMemo<RecentActivity[]>(() => {
    const workoutEntries = workouts.map((workout) => ({
      id: `workout-${workout.id}`,
      createdAt: workout.created_at,
      title: workout.exercise,
      detail: `${workout.weight} kg · ${workout.sets ?? "—"} sets × ${workout.reps} reps`,
      kind: "workout" as const,
    }));
    const nutritionEntries = nutrition.map((entry) => ({
      id: `nutrition-${entry.id}`,
      createdAt: entry.created_at,
      title: entry.meal_name,
      detail: `${entry.calories} kcal`,
      kind: "nutrition" as const,
    }));

    return [...workoutEntries, ...nutritionEntries]
      .sort(
        (first, second) =>
          new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
      )
      .slice(0, 6);
  }, [nutrition, workouts]);

  const summaryCards: Array<{
    label: string;
    value: string;
    detail: string;
    Icon: IconType;
  }> = [
    {
      label: "Exercise entries · last 7 days",
      value: String(weeklyWorkoutEntries),
      detail: "Saved workout log entries",
      Icon: LuDumbbell,
    },
    {
      label: "Calories logged · today",
      value: caloriesToday.toLocaleString(),
      detail: "From your nutrition log",
      Icon: LuFlame,
    },
    {
      label: "Saved workout plans",
      value: String(workoutPlans.length),
      detail: "Your persisted training plans",
      Icon: LuCalendarDays,
    },
    {
      label: "Saved meal plans",
      value: String(mealPlans.length),
      detail: "Your persisted weekly plans",
      Icon: LuUtensils,
    },
  ];

  const today = dateFormatter.format(now);

  return (
    <div className={`dashboard-shell${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
      <DashboardSidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        user={user}
      />

      <main className="dashboard-main">
        <DashboardHeader
          date={today}
          onMenuClick={() => setMobileMenuOpen(true)}
          onViewPrograms={() => navigate("/dashboard/workout-plan")}
          user={user}
        />

        {isLoading ? (
          <section className="dashboard-card dashboard-data-state" role="status">
            Loading your saved activity…
          </section>
        ) : errorMessage ? (
          <section className="dashboard-card dashboard-data-state" role="alert">
            <p>{errorMessage}</p>
            <button onClick={() => setRetryCount((count) => count + 1)} type="button">
              Retry
            </button>
          </section>
        ) : (
          <>
            <section className="dashboard-summary-grid" aria-label="Your saved activity">
              {summaryCards.map(({ label, value, detail, Icon }) => (
                <article className="dashboard-card dashboard-summary-card" key={label}>
                  <div className="dashboard-summary-heading">
                    <h2>{label}</h2>
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <p>{value}</p>
                  <span>{detail}</span>
                </article>
              ))}
            </section>

            <div className="dashboard-data-grid">
              <section className="dashboard-card dashboard-data-card">
                <header className="dashboard-data-heading">
                  <div>
                    <h2>Recent activity</h2>
                    <p>Workout and nutrition entries saved to your account.</p>
                  </div>
                </header>
                {recentActivity.length === 0 ? (
                  <div className="dashboard-empty-state">
                    <p>No activity logged yet.</p>
                    <button onClick={() => navigate("/dashboard/workout-plan")} type="button">
                      Open workout plans
                    </button>
                  </div>
                ) : (
                  <ul className="dashboard-entry-list">
                    {recentActivity.map((entry) => (
                      <li className="dashboard-entry-item" key={entry.id}>
                        <span
                          className="dashboard-entry-icon"
                          aria-hidden="true"
                        >
                          {entry.kind === "workout" ? (
                            <LuDumbbell size={17} />
                          ) : (
                            <LuUtensils size={17} />
                          )}
                        </span>
                        <div>
                          <strong>{entry.title}</strong>
                          <span>{entry.detail}</span>
                        </div>
                        <time dateTime={entry.createdAt}>
                          {entryDateFormatter.format(new Date(entry.createdAt))}
                        </time>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="dashboard-card dashboard-data-card">
                <header className="dashboard-data-heading">
                  <div>
                    <h2>Your saved plans</h2>
                    <p>Plans currently stored in your account.</p>
                  </div>
                  <button
                    className="dashboard-text-button"
                    onClick={() => navigate("/dashboard/workout-plan")}
                    type="button"
                  >
                    View programs
                  </button>
                </header>

                {workoutPlans.length === 0 && mealPlans.length === 0 ? (
                  <div className="dashboard-empty-state">
                    <p>You haven’t saved a workout or meal plan yet.</p>
                    <button onClick={() => navigate("/dashboard/workout-plan")} type="button">
                      Create a workout plan
                    </button>
                  </div>
                ) : (
                  <ul className="dashboard-plan-list">
                    {workoutPlans.slice(0, 3).map((savedPlan) => (
                      <li key={`workout-plan-${savedPlan.id}`}>
                        <span className="dashboard-plan-kind">Workout</span>
                        <div>
                          <strong>{savedPlan.plan.title}</strong>
                          <span>
                            {savedPlan.plan.goal} · {savedPlan.plan.days_per_week} days/week
                          </span>
                        </div>
                      </li>
                    ))}
                    {mealPlans.slice(0, 3).map((savedPlan) => (
                      <li key={`meal-plan-${savedPlan.id}`}>
                        <span className="dashboard-plan-kind">Meal plan</span>
                        <div>
                          <strong>{savedPlan.plan.title}</strong>
                          <span>
                            {savedPlan.plan.daily_calories.toLocaleString()} kcal/day ·{" "}
                            {savedPlan.plan.goal}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
            <AiTrainerCard />
          </>
        )}
      </main>
    </div>
  );
}
