import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import {
  LuActivity,
  LuCheck,
  LuDumbbell,
  LuMenu,
  LuPlus,
  LuSparkles,
  LuTrash2,
} from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import WorkoutLogSection, {
  type WorkoutLogPrefill,
} from "./components/WorkoutLogSection";
import {
  createWorkoutPlan,
  deleteWorkoutPlan,
  getWorkoutPlans,
  setWorkoutExerciseCompletion,
  updateWorkoutPlan,
  type SavedWorkoutPlan,
} from "../../api/workouts";
import type { WorkoutExercise } from "../../types/dashboard";
import { useAuthUser } from "../auth/RequireAuth";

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
  const location = useLocation();
  const addedExerciseKey = useRef("");
  const navigationState: unknown = location.state;
  const addedExercise =
    typeof navigationState === "object" &&
    navigationState !== null &&
    "addedExercise" in navigationState &&
    isWorkoutExercise(navigationState.addedExercise)
      ? navigationState.addedExercise
      : null;
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [plans, setPlans] = useState<SavedWorkoutPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingAiPlan, setIsGeneratingAiPlan] = useState(false);
  const [pendingExerciseId, setPendingExerciseId] = useState("");
  const [workoutLogPrefill, setWorkoutLogPrefill] =
    useState<WorkoutLogPrefill | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [focus, setFocus] = useState("Strength & consistency");
  const [sessionsPerWeek, setSessionsPerWeek] = useState(4);
  const [draftFocus, setDraftFocus] = useState(focus);
  const [draftSessionsPerWeek, setDraftSessionsPerWeek] = useState(sessionsPerWeek);
  const user = useAuthUser();

  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) ?? null;
  const schedule = selectedPlan?.plan.schedule ?? [];
  const dayIndex = Math.min(selectedDayIndex, Math.max(schedule.length - 1, 0));
  const activeDay = schedule[dayIndex];
  const exercises: WorkoutExercise[] = (activeDay?.exercises ?? []).map(
    (exercise, exerciseIndex) => {
      const id = `day-${dayIndex}-exercise-${exerciseIndex}`;
      return {
        id,
        name: exercise.name,
        setsAndReps: `${exercise.sets} × ${exercise.reps}`,
        target: `RPE ${exercise.rpe}`,
        completed: selectedPlan?.completed_exercises.includes(id) ?? false,
      };
    },
  );
  const completedCount = exercises.filter((exercise) => exercise.completed).length;
  const weeklyProgress = Math.min(
    Math.round((completedCount / Math.max(exercises.length, 1)) * 100),
    100,
  );

  useEffect(() => {
    let active = true;
    getWorkoutPlans()
      .then((savedPlans) => {
        if (!active) return;
        setPlans(savedPlans);
        setSelectedPlanId((current) =>
          savedPlans.some((plan) => plan.id === current)
            ? current
            : savedPlans[0]?.id ?? "",
        );
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Saved programs could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!addedExercise || isLoading) return;
    if (!selectedPlan) {
      setNotice("Create a saved program before adding an exercise from the library.");
      return;
    }

    const requestKey = `${selectedPlan.id}:${addedExercise.id}`;
    if (addedExerciseKey.current === requestKey) return;
    const firstDay = selectedPlan.plan.schedule[0];
    if (!firstDay) {
      setNotice("This program has no training days to add the exercise to.");
      return;
    }
    if (firstDay.exercises.some((exercise) => exercise.name === addedExercise.name)) {
      addedExerciseKey.current = requestKey;
      setNotice(`${addedExercise.name} is already in this program.`);
      return;
    }

    const match = addedExercise.setsAndReps.match(/^(\d+)\s*[×x]\s*(.+)$/i);
    const newExercise = {
      name: addedExercise.name,
      sets: match ? Number(match[1]) : 3,
      reps: match ? match[2].replace(/\s+reps?$/i, "") : "8-10",
      rpe: Number(addedExercise.target.match(/RPE\s*(\d+)/i)?.[1] ?? 7),
    };
    const scheduleWithExercise = selectedPlan.plan.schedule.map((day, index) =>
      index === 0 ? { ...day, exercises: [...day.exercises, newExercise] } : day,
    );

    addedExerciseKey.current = requestKey;
    updateWorkoutPlan(selectedPlan.id, { schedule: scheduleWithExercise })
      .then((updated) => {
        setPlans((current) =>
          current.map((plan) => (plan.id === updated.id ? updated : plan)),
        );
        setNotice(`${addedExercise.name} was added to the saved program.`);
      })
      .catch((error: unknown) => {
        addedExerciseKey.current = "";
        setErrorMessage(
          error instanceof Error ? error.message : "The exercise could not be added.",
        );
      });
  }, [addedExercise, isLoading, selectedPlan]);

  function updateNotice(message: string) {
    setNotice(message);
    setErrorMessage("");
  }

  function openPreferences() {
    setCreatingPlan(false);
    setDraftFocus(selectedPlan?.plan.goal ?? focus);
    setDraftSessionsPerWeek(
      selectedPlan?.plan.days_per_week ?? sessionsPerWeek,
    );
    setPreferencesOpen(true);
  }

  function openCreateProgram() {
    setCreatingPlan(true);
    setDraftFocus(focus);
    setDraftSessionsPerWeek(sessionsPerWeek);
    setPreferencesOpen(true);
  }

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsGeneratingAiPlan(true);
    setErrorMessage("");

    try {
      if (creatingPlan) {
        const created = await createWorkoutPlan({
          goal: draftFocus.trim(),
          fitness_level: "intermediate",
          days_per_week: draftSessionsPerWeek,
        });
        setPlans((current) => [created, ...current]);
        setSelectedPlanId(created.id);
        setSelectedDayIndex(0);
        setFocus(created.plan.goal);
        setSessionsPerWeek(created.plan.days_per_week);
        updateNotice(`${created.plan.title} was generated and saved.`);
      } else if (selectedPlan) {
        const updated = await updateWorkoutPlan(selectedPlan.id, {
          goal: draftFocus.trim(),
          days_per_week: draftSessionsPerWeek,
        });
        setPlans((current) =>
          current.map((plan) => (plan.id === updated.id ? updated : plan)),
        );
        setFocus(updated.plan.goal);
        setSessionsPerWeek(updated.plan.days_per_week);
        updateNotice("Program preferences saved.");
      }
      setPreferencesOpen(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The program could not be saved.",
      );
    } finally {
      setIsGeneratingAiPlan(false);
    }
  }

  async function toggleExercise(exerciseId: string, completed: boolean) {
    if (!selectedPlan) return;
    setPendingExerciseId(exerciseId);
    setErrorMessage("");
    try {
      const updated = await setWorkoutExerciseCompletion(
        selectedPlan.id,
        exerciseId,
        !completed,
      );
      setPlans((current) =>
        current.map((plan) => (plan.id === updated.id ? updated : plan)),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Completion could not be saved.",
      );
    } finally {
      setPendingExerciseId("");
    }
  }

  async function removeProgram() {
    if (!selectedPlan) return;
    setErrorMessage("");
    try {
      await deleteWorkoutPlan(selectedPlan.id);
      const remaining = plans.filter((plan) => plan.id !== selectedPlan.id);
      setPlans(remaining);
      setSelectedPlanId(remaining[0]?.id ?? "");
      setSelectedDayIndex(0);
      updateNotice("Program deleted.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The program could not be deleted.",
      );
    }
  }

  return (
    <div className={`dashboard-shell${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
      <DashboardSidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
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
              <p>Your saved programs and training history.</p>
            </div>
          </div>
          {selectedPlan ? (
            <div className="workout-plan-header-actions">
              <button className="workout-modify-button" onClick={openPreferences} type="button">
                Edit preferences
              </button>
              <button className="workout-preferences-button" onClick={openCreateProgram} type="button">
                <LuPlus size={14} /> Generate program
              </button>
            </div>
          ) : (
            <button className="workout-preferences-button" onClick={openCreateProgram} type="button">
              <LuPlus size={14} /> Create a program
            </button>
          )}
        </header>

        {errorMessage && (
          <div className="dashboard-notice is-error" role="alert">{errorMessage}</div>
        )}
        {notice && (
          <div className="dashboard-notice" role="status">
            <span>{notice}</span>
            <button aria-label="Dismiss message" onClick={() => updateNotice("")} type="button">
              ×
            </button>
          </div>
        )}

        {isLoading ? (
          <section className="training-week-card" role="status">Loading saved programs…</section>
        ) : selectedPlan ? (
          <>
            <section aria-label="Saved training program" className="training-week-card">
              <div className="training-week-heading">
                <h2>Your saved programs</h2>
                <div className="workout-program-select">
                  <label htmlFor="saved-program-select">Program</label>
                  <select
                    id="saved-program-select"
                    onChange={(event) => {
                      setSelectedPlanId(event.target.value);
                      setSelectedDayIndex(0);
                    }}
                    value={selectedPlan.id}
                  >
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.plan.title}
                      </option>
                    ))}
                  </select>
                  <button
                    aria-label="Delete selected program"
                    className="workout-delete-program"
                    onClick={() => void removeProgram()}
                    type="button"
                  >
                    <LuTrash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="training-week-days">
                {schedule.map((day, index) => (
                  <button
                    aria-pressed={dayIndex === index}
                    className={`training-day${dayIndex === index ? " is-today" : ""}`}
                    key={`${day.day}-${index}`}
                    onClick={() => setSelectedDayIndex(index)}
                    type="button"
                  >
                    <span className="training-day-date">{day.day}</span>
                    <strong>{day.focus}</strong>
                    <span className="training-day-status">{day.exercises.length} exercises</span>
                  </button>
                ))}
              </div>
            </section>

            <div className="workout-plan-content">
              <section aria-label="Selected program workout" className="today-workout-card">
                <header className="today-workout-heading">
                  <span className="plan-section-icon" aria-hidden="true">
                    <LuDumbbell size={17} />
                  </span>
                  <div>
                    <h2>{activeDay?.focus ?? selectedPlan.plan.title}</h2>
                    <p>{selectedPlan.plan.goal} · {exercises.length} exercises</p>
                  </div>
                  <span className="plan-personalized-badge">
                    <LuSparkles size={12} aria-hidden="true" />
                    Saved program
                  </span>
                </header>

                {activeDay && exercises.length > 0 ? (
                  <div className="plan-exercise-table" role="table" aria-label="Workout exercises">
                    <div className="plan-exercise-row plan-exercise-table-heading" role="row">
                      <span role="columnheader">Exercise</span>
                      <span role="columnheader">Sets × reps</span>
                      <span role="columnheader">Target</span>
                      <span role="columnheader">Rest</span>
                      <span role="columnheader">Log</span>
                      <span aria-hidden="true" />
                    </div>
                    {exercises.map((exercise, exerciseIndex) => {
                      const planExercise = activeDay.exercises[exerciseIndex];
                      return (
                        <div
                          className={`plan-exercise-row${exercise.completed ? " is-complete" : ""}`}
                          key={exercise.id}
                          role="row"
                        >
                          <span className="plan-exercise-name" role="cell">{exercise.name}</span>
                          <span role="cell">{exercise.setsAndReps}</span>
                          <span role="cell">{exercise.target}</span>
                          <span role="cell">{restPeriods[exercise.id] ?? "60 sec"}</span>
                          <span className="plan-exercise-log-cell" role="cell">
                            <button
                              aria-label={`Add ${exercise.name} to workout log`}
                              className="plan-exercise-log-button"
                              onClick={() => {
                                setWorkoutLogPrefill({
                                  exercise: planExercise.name,
                                  sets: planExercise.sets,
                                  plannedReps: planExercise.reps,
                                  rpe: planExercise.rpe,
                                });
                                document
                                  .getElementById("workout-log")
                                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
                              }}
                              type="button"
                            >
                              Log
                            </button>
                          </span>
                          <span className="plan-exercise-check-cell" role="cell">
                            <button
                              aria-checked={exercise.completed}
                              aria-label={`${exercise.completed ? "Mark incomplete" : "Mark complete"}: ${exercise.name}`}
                              className={`exercise-check${exercise.completed ? " is-checked" : ""}`}
                              disabled={pendingExerciseId === exercise.id}
                              onClick={() => void toggleExercise(exercise.id, exercise.completed)}
                              role="checkbox"
                              type="button"
                            >
                              {exercise.completed && <LuCheck size={13} aria-hidden="true" />}
                            </button>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="workout-empty-state">This program day has no exercises.</p>
                )}

                <footer className="workout-plan-card-footer">
                  <p aria-live="polite">
                    {completedCount} of {exercises.length} exercises completed
                  </p>
                  <span>{selectedPlan.plan.days_per_week} training days per week</span>
                </footer>
              </section>

              <aside className="workout-plan-aside">
                <section className="program-summary-card">
                  <h2>Your program</h2>
                  <strong>{selectedPlan.plan.goal}</strong>
                  <p>{selectedPlan.plan.days_per_week} sessions / week · {selectedPlan.plan.fitness_level}</p>
                  <div className="program-goal-heading">
                    <span>Selected day progress</span>
                    <strong>{completedCount} / {exercises.length}</strong>
                  </div>
                  <div
                    aria-label={`${weeklyProgress} percent of selected workout completed`}
                    className="program-goal-progress"
                    role="progressbar"
                    aria-valuenow={weeklyProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span style={{ width: `${weeklyProgress}%` }} />
                  </div>
                  <p className="program-goal-note">
                    {selectedPlan.plan.title}
                  </p>
                </section>

                <section className="readiness-card">
                  <div className="readiness-card-heading">
                    <LuActivity size={17} aria-hidden="true" />
                    <h2>Program instructions</h2>
                  </div>
                  <p>{selectedPlan.plan.instructions}</p>
                  <span>Completion marks are saved to this program.</span>
                </section>
              </aside>
            </div>
          </>
        ) : (
          <section className="workout-empty-state" role="status">
            <LuDumbbell size={24} aria-hidden="true" />
            <h2>{errorMessage ? "Programs could not be loaded" : "No saved programs yet"}</h2>
            <p>
              Generate a program to save it to your account, mark exercises complete, and continue
              after a page reload.
            </p>
            <button className="workout-preferences-button" onClick={openCreateProgram} type="button">
              <LuPlus size={14} /> Create a program
            </button>
          </section>
        )}

        <WorkoutLogSection prefill={workoutLogPrefill} />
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
            <h2 id="program-preferences-title">
              {creatingPlan ? "Generate a saved program" : "Program preferences"}
            </h2>
            <p>
              {creatingPlan
                ? "The AI-generated program will be saved to your account."
                : "Update the saved program preferences."}
            </p>
            <label htmlFor="program-focus">Training goal</label>
            <input
              id="program-focus"
              maxLength={200}
              onChange={(event) => setDraftFocus(event.target.value)}
              required
              value={draftFocus}
            />
            <label htmlFor="sessions-per-week">Sessions per week</label>
            <input
              id="sessions-per-week"
              max={7}
              min={1}
              onChange={(event) => setDraftSessionsPerWeek(Number(event.target.value))}
              required
              type="number"
              value={draftSessionsPerWeek}
            />
            <div className="preferences-dialog-actions">
              <button onClick={() => setPreferencesOpen(false)} type="button">
                Cancel
              </button>
              <button disabled={isGeneratingAiPlan} type="submit">
                {isGeneratingAiPlan
                  ? creatingPlan ? "Generating…" : "Saving…"
                  : creatingPlan ? "Generate & save" : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
