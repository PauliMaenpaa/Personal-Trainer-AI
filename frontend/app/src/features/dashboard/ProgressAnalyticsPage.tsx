import { useEffect, useMemo, useState } from "react";
import {
  LuActivity,
  LuChartNoAxesCombined,
  LuDumbbell,
  LuFlame,
  LuMenu,
  LuUtensils,
} from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import {
  getNutritionLogs,
  getWorkoutLogs,
  type NutritionLog,
  type WorkoutLog,
} from "../../api/tracking";
import DashboardSidebar from "./components/DashboardSidebar";
import { useAuthUser } from "../auth/RequireAuth";

type PeriodDays = 7 | 30 | 90;

interface TrendBucket {
  label: string;
  workoutEntries: number;
  volumeKg: number;
  volumeEntries: number;
  mealEntries: number;
  calories: number;
}

interface ExerciseProgress {
  name: string;
  entries: number;
  latestEstimatedOneRm: number;
  change: number | null;
}

const periods: Array<{ days: PeriodDays; label: string }> = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const shortWeekdayFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
});

function getLocalDayOrdinal(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

function getLocalDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function isInPeriod(value: string, startDate: Date, endDate: Date): boolean {
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) &&
    date.getTime() >= startDate.getTime() &&
    date.getTime() <= endDate.getTime()
  );
}

function estimatedOneRepMax(workout: WorkoutLog): number {
  return workout.reps === 1
    ? workout.weight
    : workout.weight * (1 + workout.reps / 30);
}

function buildTrendBuckets(
  workouts: WorkoutLog[],
  meals: NutritionLog[],
  days: PeriodDays,
  now: Date,
): TrendBucket[] {
  const rangeStart = new Date(now);
  rangeStart.setHours(0, 0, 0, 0);
  rangeStart.setDate(rangeStart.getDate() - days + 1);
  const bucketSizeDays = days === 7 ? 1 : days === 30 ? 5 : 10;
  const bucketCount = Math.ceil(days / bucketSizeDays);
  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const bucketStart = addDays(rangeStart, index * bucketSizeDays);
    return {
      label:
        days === 7
          ? shortWeekdayFormatter.format(bucketStart)
          : shortDateFormatter.format(bucketStart),
      workoutEntries: 0,
      volumeKg: 0,
      volumeEntries: 0,
      mealEntries: 0,
      calories: 0,
    };
  });
  const firstDayOrdinal = getLocalDayOrdinal(rangeStart);

  for (const workout of workouts) {
    const createdAt = new Date(workout.created_at);
    if (!isInPeriod(workout.created_at, rangeStart, now)) continue;
    const bucketIndex = Math.floor(
      (getLocalDayOrdinal(createdAt) - firstDayOrdinal) / bucketSizeDays,
    );
    const bucket = buckets[bucketIndex];
    if (!bucket) continue;

    bucket.workoutEntries += 1;
    if (workout.sets !== null && workout.sets > 0) {
      bucket.volumeKg += workout.weight * workout.reps * workout.sets;
      bucket.volumeEntries += 1;
    }
  }

  for (const meal of meals) {
    if (!isInPeriod(meal.created_at, rangeStart, now)) continue;
    const createdAt = new Date(meal.created_at);
    const bucketIndex = Math.floor(
      (getLocalDayOrdinal(createdAt) - firstDayOrdinal) / bucketSizeDays,
    );
    const bucket = buckets[bucketIndex];
    if (!bucket) continue;

    bucket.mealEntries += 1;
    bucket.calories += meal.calories;
  }

  return buckets;
}

function buildExerciseProgress(workouts: WorkoutLog[]): ExerciseProgress[] {
  const entriesByExercise = new Map<string, WorkoutLog[]>();
  for (const workout of workouts) {
    const key = workout.exercise.trim().toLocaleLowerCase();
    const entries = entriesByExercise.get(key) ?? [];
    entries.push(workout);
    entriesByExercise.set(key, entries);
  }

  return [...entriesByExercise.values()]
    .map((entries) => {
      entries.sort(
        (first, second) =>
          new Date(first.created_at).getTime() - new Date(second.created_at).getTime(),
      );
      const current = entries[entries.length - 1];
      const previous = entries.length > 1 ? entries[entries.length - 2] : null;
      const currentEstimate = estimatedOneRepMax(current);
      return {
        name: current.exercise,
        entries: entries.length,
        latestEstimatedOneRm: currentEstimate,
        change: previous
          ? currentEstimate - estimatedOneRepMax(previous)
          : null,
      };
    })
    .sort((first, second) => second.entries - first.entries || first.name.localeCompare(second.name));
}

function TrendChart({
  title,
  description,
  buckets,
  valueKey,
  dataKey,
  unit,
  periodDays,
}: {
  title: string;
  description: string;
  buckets: TrendBucket[];
  valueKey: "workoutEntries" | "calories";
  dataKey: "workoutEntries" | "mealEntries";
  unit: string;
  periodDays: PeriodDays;
}) {
  const maxValue = Math.max(...buckets.map((bucket) => bucket[valueKey]), 0);

  return (
    <section className="analytics-card analytics-chart-card">
      <header className="analytics-card-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </header>
      <div className="analytics-chart" role="list" aria-label={title}>
        {buckets.map((bucket) => {
          const value = bucket[valueKey];
          const hasEntries = bucket[dataKey] > 0;
          const heightPercent =
            hasEntries && maxValue > 0 ? Math.max((value / maxValue) * 100, 4) : 0;
          const valueLabel = hasEntries ? `${value.toLocaleString()} ${unit}` : "No entries";
          return (
            <div
              className="analytics-chart-column"
              key={bucket.label}
              role="listitem"
              aria-label={`${bucket.label}: ${valueLabel}`}
            >
              <span className="analytics-chart-value">
                {hasEntries ? value.toLocaleString() : "—"}
              </span>
              <div className="analytics-chart-track">
                <span
                  className={`analytics-chart-bar${hasEntries ? "" : " is-empty"}`}
                  style={{ height: `${heightPercent}%` }}
                />
              </div>
              <span className="analytics-chart-label">{bucket.label}</span>
            </div>
          );
        })}
      </div>
      <p className="analytics-chart-unit">
        {unit} per {periodDays === 7 ? "day" : periodDays === 30 ? "5 days" : "10 days"}
      </p>
    </section>
  );
}

export default function ProgressAnalyticsPage() {
  const navigate = useNavigate();
  const user = useAuthUser();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [meals, setMeals] = useState<NutritionLog[]>([]);
  const [periodDays, setPeriodDays] = useState<PeriodDays>(30);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate] = useState(() => new Date());

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage("");
    Promise.all([getWorkoutLogs(), getNutritionLogs()])
      .then(([savedWorkouts, savedMeals]) => {
        if (!active) return;
        setWorkouts(savedWorkouts);
        setMeals(savedMeals);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(
          error instanceof Error ? error.message : "Your progress data could not be loaded.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  const startDate = new Date(referenceDate);
  startDate.setHours(0, 0, 0, 0);
  startDate.setDate(startDate.getDate() - periodDays + 1);

  const periodWorkouts = useMemo(
    () => workouts.filter((workout) => isInPeriod(workout.created_at, startDate, referenceDate)),
    [periodDays, referenceDate, workouts],
  );
  const periodMeals = useMemo(
    () => meals.filter((meal) => isInPeriod(meal.created_at, startDate, referenceDate)),
    [meals, periodDays, referenceDate],
  );
  const buckets = useMemo(
    () => buildTrendBuckets(workouts, meals, periodDays, referenceDate),
    [meals, periodDays, referenceDate, workouts],
  );
  const exerciseProgress = useMemo(
    () => buildExerciseProgress(periodWorkouts),
    [periodWorkouts],
  );

  const volumeEntries = periodWorkouts.filter((workout) => workout.sets !== null);
  const loggedVolume = volumeEntries.reduce(
    (total, workout) => total + workout.weight * workout.reps * (workout.sets ?? 0),
    0,
  );
  const caloriesByDay = new Map<string, number>();
  for (const meal of periodMeals) {
    const key = getLocalDayKey(new Date(meal.created_at));
    caloriesByDay.set(key, (caloriesByDay.get(key) ?? 0) + meal.calories);
  }
  const averageCalories = caloriesByDay.size
    ? Math.round([...caloriesByDay.values()].reduce((sum, value) => sum + value, 0) / caloriesByDay.size)
    : null;

  const summaryCards = [
    {
      label: "Exercise entries",
      value: periodWorkouts.length.toLocaleString(),
      detail: `In the last ${periodDays} days`,
      Icon: LuDumbbell,
    },
    {
      label: "Logged training volume",
      value: `${Math.round(loggedVolume).toLocaleString()} kg`,
      detail: `${volumeEntries.length} entries include a set count`,
      Icon: LuActivity,
    },
    {
      label: "Meals logged",
      value: periodMeals.length.toLocaleString(),
      detail: `In the last ${periodDays} days`,
      Icon: LuUtensils,
    },
    {
      label: "Average calories",
      value: averageCalories === null ? "—" : `${averageCalories.toLocaleString()} kcal`,
      detail: `${caloriesByDay.size} days with meal entries`,
      Icon: LuFlame,
    },
  ];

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
              <p>Trends from your saved workout and nutrition logs.</p>
            </div>
          </div>
          <div aria-label="Analytics period" className="analytics-period-selector">
            {periods.map((period) => (
              <button
                aria-pressed={periodDays === period.days}
                className={periodDays === period.days ? "is-selected" : ""}
                key={period.days}
                onClick={() => setPeriodDays(period.days)}
                type="button"
              >
                {period.label}
              </button>
            ))}
          </div>
        </header>

        {isLoading ? (
          <section className="analytics-state-card" role="status">
            Loading your saved progress…
          </section>
        ) : errorMessage ? (
          <section className="analytics-state-card is-error" role="alert">
            <p>{errorMessage}</p>
            <button onClick={() => setRetryCount((count) => count + 1)} type="button">
              Retry
            </button>
          </section>
        ) : (
          <>
            <section aria-label={`Progress summary for the last ${periodDays} days`} className="analytics-summary-grid">
              {summaryCards.map(({ label, value, detail, Icon }) => (
                <article className="analytics-card analytics-summary-card" key={label}>
                  <div className="analytics-summary-heading">
                    <h2>{label}</h2>
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <p>{value}</p>
                  <span>{detail}</span>
                </article>
              ))}
            </section>

            <div className="analytics-chart-grid">
              <TrendChart
                title="Workout activity"
                description="Logged exercise entries over the selected period."
                buckets={buckets}
                valueKey="workoutEntries"
                dataKey="workoutEntries"
                unit="entries"
                periodDays={periodDays}
              />
              <TrendChart
                title="Calories logged"
                description="Calories recorded in your food diary."
                buckets={buckets}
                valueKey="calories"
                dataKey="mealEntries"
                unit="kcal"
                periodDays={periodDays}
              />
            </div>

            <section className="analytics-card analytics-strength-card">
              <header className="analytics-card-heading">
                <div>
                  <h2>Strength progression</h2>
                  <p>
                    Estimated 1RM using the Epley formula from your latest logged set per exercise.
                  </p>
                </div>
              </header>
              {exerciseProgress.length === 0 ? (
                <div className="analytics-empty-state">
                  No workout entries in this period. Log a workout to start tracking progress.
                  <button onClick={() => navigate("/dashboard/workout-plan")} type="button">
                    Open workout plans
                  </button>
                </div>
              ) : (
                <div className="analytics-table-scroll">
                  <table className="analytics-strength-table">
                    <thead>
                      <tr>
                        <th scope="col">Exercise</th>
                        <th scope="col">Entries</th>
                        <th scope="col">Latest estimated 1RM</th>
                        <th scope="col">Change vs previous</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exerciseProgress.map((exercise) => (
                        <tr key={exercise.name.toLocaleLowerCase()}>
                          <th scope="row">{exercise.name}</th>
                          <td>{exercise.entries}</td>
                          <td>{exercise.latestEstimatedOneRm.toFixed(1)} kg</td>
                          <td>
                            {exercise.change === null ? (
                              <span className="analytics-neutral-change">Log again to compare</span>
                            ) : (
                              <span
                                className={
                                  exercise.change > 0
                                    ? "analytics-positive-change"
                                    : exercise.change < 0
                                      ? "analytics-negative-change"
                                      : "analytics-neutral-change"
                                }
                              >
                                {exercise.change > 0 ? "+" : ""}
                                {exercise.change.toFixed(1)} kg
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <p className="analytics-data-note">
              Statistics are calculated from the latest 100 workout and 100 nutrition records
              available from your account.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
