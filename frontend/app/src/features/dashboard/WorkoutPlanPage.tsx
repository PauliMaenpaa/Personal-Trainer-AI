import { useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  LuActivity,
  LuCheck,
  LuClock3,
  LuDumbbell,
  LuMenu,
  LuSparkles,
} from "react-icons/lu";
import type { FormEvent } from "react";
import DashboardSidebar from "./components/DashboardSidebar";
import { dashboardMockData } from "../../data/dashboard.mock";
import { generateAiWorkoutPlan } from "../../api/ai";
import type { WorkoutExercise } from "../../types/dashboard";
import { getAuthUser } from "../auth/session";

const trainingWeek = [
  { day: "MON", date: "9", title: "Upper body", status: "Completed" },
  { day: "TUE", date: "10", title: "Recovery", status: "Rest day" },
  { day: "WED", date: "11", title: "Lower body", status: "Completed" },
  { day: "THU", date: "12", title: "Recovery", status: "Rest day" },
  { day: "FRI", date: "13", title: "Full body", status: "Completed" },
  { day: "SAT", date: "14", title: "Recovery", status: "Rest day" },
  { day: "SUN", date: "15", title: "Upper body", status: "In progress" },
];

const restPeriods: Record<string, string> = {
  "bench-press": "90 sec",
  "lat-pulldown": "90 sec",
  "dumbbell-press": "60 sec",
  "cable-row": "60 sec",
  "bicep-curl": "60 sec",
};

function isWorkoutExercise(value: unknown): value is WorkoutExercise {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "setsAndReps" in value &&
    typeof value.setsAndReps === "string" &&
    "target" in value &&
    typeof value.target === "string" &&
    "completed" in value &&
    typeof value.completed === "boolean"
  );
}

export default function WorkoutPlanPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const workoutRef = useRef<HTMLElement>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigationState: unknown = location.state;
  const addedExercise =
    typeof navigationState === "object" &&
    navigationState !== null &&
    "addedExercise" in navigationState &&
    isWorkoutExercise(navigationState.addedExercise)
      ? navigationState.addedExercise
      : null;
  const alreadyPlanned = Boolean(
    addedExercise &&
      dashboardMockData.workout.exercises.some(
        (exercise) => exercise.id === addedExercise.id,
      ),
  );
  const [exercises, setExercises] = useState(() => {
    if (!addedExercise || alreadyPlanned) return dashboardMockData.workout.exercises;
    return [...dashboardMockData.workout.exercises, addedExercise];
  });
  const [notice, setNotice] = useState(
    addedExercise
      ? alreadyPlanned
        ? `${addedExercise.name} is already in today's workout.`
        : `${addedExercise.name} was added to today's workout.`
      : "",
  );
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [focus, setFocus] = useState("Strength & consistency");
  const [todayFocus, setTodayFocus] = useState("Upper Body Strength");
  const [sessionsPerWeek, setSessionsPerWeek] = useState(4);
  const [draftFocus, setDraftFocus] = useState(focus);
  const [draftSessionsPerWeek, setDraftSessionsPerWeek] = useState(sessionsPerWeek);
  const [isGeneratingAiPlan, setIsGeneratingAiPlan] = useState(false);
  const user = getAuthUser();

  if (!user) {
    return <Navigate to="/" replace />;
  }

  function updateNotice(message: string, isError = false) {
    setNotice(message);
    setNoticeIsError(isError);
  }

  function handleNavigation(label: string) {
    if (label === "Dashboard") {
      navigate("/dashboard");
    } else if (label === "AI Coach Chat") {
      navigate("/dashboard/chat");
    } else if (label === "Nutrition & Macros") {
      navigate("/dashboard/nutrition");
    } else if (label === "Exercise Library") {
      navigate("/dashboard/exercise-library");
    } else if (label === "My Profile") {
      navigate("/dashboard/profile");
    } else if (label === "Settings") {
      navigate("/dashboard/settings");
    } else if (label === "Progress Analytics") {
      navigate("/dashboard/analytics");
    } else if (label !== "Workout Plan") {
      updateNotice(`${label} will be available in a future update.`);
    }
  }

  function toggleExercise(exerciseId: string) {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? { ...exercise, completed: !exercise.completed }
          : exercise,
      ),
    );
    updateNotice("");
  }

  async function modifyWorkout() {
    if (isGeneratingAiPlan) return;
    setIsGeneratingAiPlan(true);
    updateNotice("");
    try {
      const generatedPlan = await generateAiWorkoutPlan({
        goal: focus,
        fitness_level: "intermediate",
        days_per_week: sessionsPerWeek,
      });
      const firstDay = generatedPlan.schedule[0];
      if (!firstDay || !firstDay.exercises.length) {
        throw new Error("The generated plan did not include any exercises.");
      }

      setTodayFocus(firstDay.focus);
      setExercises(
        firstDay.exercises.map((exercise, index): WorkoutExercise => ({
          id: `ai-${index + 1}-${exercise.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          name: exercise.name,
          setsAndReps: `${exercise.sets} × ${exercise.reps}`,
          target: `RPE ${exercise.rpe}`,
          completed: false,
        })),
      );
      updateNotice(
        `${generatedPlan.title} generated. Review the exercises before starting.`,
      );
    } catch (error) {
      updateNotice(
        error instanceof Error ? error.message : "The AI workout plan could not be generated.",
        true,
      );
    } finally {
      setIsGeneratingAiPlan(false);
    }
  }

  function openPreferences() {
    setDraftFocus(focus);
    setDraftSessionsPerWeek(sessionsPerWeek);
    setPreferencesOpen(true);
  }

  function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFocus(draftFocus);
    setSessionsPerWeek(draftSessionsPerWeek);
    setPreferencesOpen(false);
    updateNotice("Your program preferences have been updated.");
  }

  function continueWorkout() {
    updateNotice("Workout started. Check off each exercise as you go.");
    workoutRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const completedCount = exercises.filter((exercise) => exercise.completed).length;
  const weeklyProgress = Math.min((3 / sessionsPerWeek) * 100, 100);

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

      <main className="dashboard-main workout-plan-main">
        <header className="workout-plan-header">
          <div className="workout-plan-title">
            <button
              aria-label="Open navigation menu"
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              type="button"
            >
              <LuMenu size={18} />
            </button>
            <div>
              <h1>Workout Plan</h1>
              <p>A smarter training week, built around you.</p>
            </div>
          </div>
          <button
            className="workout-preferences-button"
            onClick={openPreferences}
            type="button"
          >
            Edit preferences
          </button>
        </header>

        {notice && (
          <div
            className={`dashboard-notice${noticeIsError ? " is-error" : ""}`}
            role={noticeIsError ? "alert" : "status"}
          >
            <span>{notice}</span>
            <button
              aria-label="Dismiss message"
              onClick={() => updateNotice("")}
              type="button"
            >
              ×
            </button>
          </div>
        )}

        <section aria-label="Your training week" className="training-week-card">
          <div className="training-week-heading">
            <h2>Your training week</h2>
            <span>Nov 9 – 15, 2026</span>
          </div>
          <div className="training-week-days">
            {trainingWeek.map((day, index) => (
              <article
                className={`training-day${index === trainingWeek.length - 1 ? " is-today" : ""}`}
                key={day.day}
              >
                <span className="training-day-date">{day.day} {day.date}{index === trainingWeek.length - 1 ? " · TODAY" : ""}</span>
                <strong>{day.title}</strong>
                <span className={`training-day-status${day.status === "Completed" ? " is-complete" : ""}${day.status === "In progress" ? " is-progress" : ""}`}>
                  {day.status}
                </span>
              </article>
            ))}
          </div>
        </section>

        <div className="workout-plan-content">
          <section aria-label="Today's workout" className="today-workout-card" ref={workoutRef}>
            <header className="today-workout-heading">
              <span className="plan-section-icon" aria-hidden="true">
                <LuDumbbell size={17} />
              </span>
              <div>
                <h2>{todayFocus}</h2>
                <p>Today · 45 min · {exercises.length} exercises · Intermediate</p>
              </div>
              <span className="plan-personalized-badge">
                <LuSparkles size={12} aria-hidden="true" />
                AI-personalized
              </span>
            </header>

            <div className="workout-warmup">
              <strong>Warm-up</strong>
              <span>5 min mobility + 2 lighter bench press sets</span>
            </div>

            <div className="plan-exercise-table" role="table" aria-label="Workout exercises">
              <div className="plan-exercise-row plan-exercise-table-heading" role="row">
                <span role="columnheader">Exercise</span>
                <span role="columnheader">Sets × reps</span>
                <span role="columnheader">Target</span>
                <span role="columnheader">Rest</span>
                <span aria-hidden="true" />
              </div>
              {exercises.map((exercise) => (
                <div
                  className={`plan-exercise-row${exercise.completed ? " is-complete" : ""}`}
                  key={exercise.id}
                  role="row"
                >
                  <span className="plan-exercise-name" role="cell">{exercise.name}</span>
                  <span role="cell">{exercise.setsAndReps}</span>
                  <span role="cell">{exercise.target}</span>
                  <span role="cell">{restPeriods[exercise.id] ?? "60 sec"}</span>
                  <span className="plan-exercise-check-cell" role="cell">
                    <button
                      aria-checked={exercise.completed}
                      aria-label={`${exercise.completed ? "Mark incomplete" : "Mark complete"}: ${exercise.name}`}
                      className={`exercise-check${exercise.completed ? " is-checked" : ""}`}
                      onClick={() => toggleExercise(exercise.id)}
                      role="checkbox"
                      type="button"
                    >
                      {exercise.completed && <LuCheck size={13} aria-hidden="true" />}
                    </button>
                  </span>
                </div>
              ))}
            </div>

            <footer className="workout-plan-card-footer">
              <p aria-live="polite">{completedCount} of {exercises.length} exercises completed</p>
              <div>
                <button
                  className="workout-modify-button"
                  disabled={isGeneratingAiPlan}
                  onClick={modifyWorkout}
                  type="button"
                >
                  {isGeneratingAiPlan ? "Generating…" : "Modify with AI"}
                </button>
                <button className="workout-continue-button" onClick={continueWorkout} type="button">
                  Continue workout
                </button>
              </div>
            </footer>
            <p className="workout-ai-disclosure">
              AI requests are sent to Google Gemini. Avoid including sensitive health information.
            </p>
          </section>

          <aside className="workout-plan-aside">
            <section className="program-summary-card">
              <h2>Your program</h2>
              <strong>{focus}</strong>
              <p>{sessionsPerWeek} sessions / week · Gym equipment</p>
              <div className="program-goal-heading">
                <span>Weekly goal</span>
                <strong>3 / {sessionsPerWeek} sessions</strong>
              </div>
              <div
                aria-label={`${Math.round(weeklyProgress)} percent of weekly workout goal complete`}
                className="program-goal-progress"
                role="progressbar"
                aria-valuenow={Math.round(weeklyProgress)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span style={{ width: `${weeklyProgress}%` }} />
              </div>
              <p className="program-goal-note">
                {sessionsPerWeek > 3 ? "One more to hit your goal" : "Weekly goal complete"}
              </p>
              <button onClick={openPreferences} type="button">
                View program preferences
              </button>
            </section>

            <section className="readiness-card">
              <div className="readiness-card-heading">
                <LuActivity size={17} aria-hidden="true" />
                <h2>88% readiness · Ready to train</h2>
              </div>
              <p>
                Bench press felt strong last week. Try +2.5 kg on your final set today if your form stays controlled.
              </p>
              <span>Adapted to your latest recovery data</span>
            </section>
          </aside>
        </div>

        <section className="next-week-card">
          <h2>Coming up next week</h2>
          <div className="next-week-list">
            {dashboardMockData.schedule.map((item) => (
              <article key={item.id}>
                <span>{item.weekday} {item.date}</span>
                <strong>{item.title}</strong>
                <small>{item.duration} · {item.description}</small>
              </article>
            ))}
          </div>
        </section>
      </main>

      {preferencesOpen && (
        <div
          className="preferences-backdrop"
          onClick={() => setPreferencesOpen(false)}
          role="presentation"
        >
          <form
            aria-labelledby="program-preferences-title"
            aria-modal="true"
            className="preferences-dialog"
            onClick={(event) => event.stopPropagation()}
            onSubmit={savePreferences}
            role="dialog"
          >
            <h2 id="program-preferences-title">Program preferences</h2>
            <p>Adjust your training focus and weekly target.</p>
            <label htmlFor="program-focus">Training focus</label>
            <select
              id="program-focus"
              onChange={(event) => setDraftFocus(event.target.value)}
              value={draftFocus}
            >
              <option>Strength &amp; consistency</option>
              <option>Build muscle</option>
              <option>Improve endurance</option>
            </select>
            <label htmlFor="sessions-per-week">Sessions per week</label>
            <input
              id="sessions-per-week"
              max={7}
              min={1}
              onChange={(event) => setDraftSessionsPerWeek(Number(event.target.value))}
              type="number"
              value={draftSessionsPerWeek}
            />
            <div className="preferences-dialog-actions">
              <button onClick={() => setPreferencesOpen(false)} type="button">
                Cancel
              </button>
              <button type="submit">Save preferences</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
