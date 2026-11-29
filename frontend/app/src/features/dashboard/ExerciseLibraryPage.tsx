import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuDumbbell,
  LuMenu,
  LuSearch,
  LuSparkles,
} from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import {
  createExerciseLibraryEntry,
  deleteExerciseLibraryEntries,
  getExerciseLibrary,
  type ExerciseLibraryEntry,
} from "../../api/exercises";
import { useAuthUser } from "../auth/RequireAuth";

const allFocusAreas = "All focus areas";
const allLevels = "All levels";
const emptyExerciseDraft = {
  name: "",
  sets: "",
  reps: "",
  rpe: "7",
  focusAreas: "",
};

export default function ExerciseLibraryPage() {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(allFocusAreas);
  const [level, setLevel] = useState(allLevels);
  const [selectedId, setSelectedId] = useState("");
  const [exercises, setExercises] = useState<ExerciseLibraryEntry[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCustomFormOpen, setIsCustomFormOpen] = useState(false);
  const [exerciseDraft, setExerciseDraft] = useState(emptyExerciseDraft);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const user = useAuthUser();

  useEffect(() => {
    let active = true;
    getExerciseLibrary()
      .then((entries) => {
        if (active) setExercises(entries);
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Your exercise library could not be loaded.",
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

  const categories = useMemo(
    () => [
      allFocusAreas,
      ...new Set(exercises.flatMap((exercise) => exercise.focus_areas)),
    ],
    [exercises],
  );
  const levels = useMemo(
    () => [
      allLevels,
      ...new Set(
        exercises
          .map((exercise) => exercise.fitness_level)
          .filter((fitnessLevel) => fitnessLevel.trim()),
      ),
    ],
    [exercises],
  );

  const visibleExercises = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return exercises.filter((exercise) => {
      const matchesQuery =
        !normalizedQuery ||
        `${exercise.name} ${exercise.focus_areas.join(" ")}`
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesCategory =
        category === allFocusAreas || exercise.focus_areas.includes(category);
      const matchesLevel =
        level === allLevels ||
        exercise.fitness_level.toLowerCase() === level.toLowerCase();
      return matchesQuery && matchesCategory && matchesLevel;
    });
  }, [category, exercises, level, query]);

  const selectedExercise =
    visibleExercises.find((exercise) => exercise.id === selectedId) ??
    visibleExercises[0] ??
    null;
  const allVisibleSelected =
    visibleExercises.length > 0 &&
    visibleExercises.every((exercise) => selectedIds.has(exercise.id));

  function toggleVisibleSelection() {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (allVisibleSelected) {
        visibleExercises.forEach((exercise) => next.delete(exercise.id));
      } else {
        visibleExercises.forEach((exercise) => next.add(exercise.id));
      }
      return next;
    });
  }

  function toggleExerciseSelection(exerciseId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(exerciseId)) {
        next.delete(exerciseId);
      } else {
        next.add(exerciseId);
      }
      return next;
    });
  }

  async function saveCustomExercise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage("");
    setNotice("");
    try {
      const created = await createExerciseLibraryEntry({
        name: exerciseDraft.name.trim(),
        sets: Number(exerciseDraft.sets),
        reps: exerciseDraft.reps.trim(),
        rpe: Number(exerciseDraft.rpe),
        focus_areas: exerciseDraft.focusAreas
          .split(",")
          .map((focus) => focus.trim())
          .filter(Boolean),
      });
      setExercises((current) => [created, ...current]);
      setSelectedId(created.id);
      setSelectedIds((current) => new Set([...current, created.id]));
      setExerciseDraft(emptyExerciseDraft);
      setIsCustomFormOpen(false);
      setNotice("Exercise added to your library.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The exercise could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteSelectedExercises() {
    if (selectedIds.size === 0) return;
    setIsDeleting(true);
    setErrorMessage("");
    setNotice("");
    try {
      const idsToDelete = [...selectedIds];
      await deleteExerciseLibraryEntries(idsToDelete);
      setExercises((current) =>
        current.filter((exercise) => !selectedIds.has(exercise.id)),
      );
      setSelectedIds(new Set());
      setSelectedId("");
      setNotice(
        `${idsToDelete.length} exercise${idsToDelete.length === 1 ? "" : "s"} removed from your library.`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Selected exercises could not be deleted.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  function addToWorkout() {
    if (!selectedExercise) return;
    navigate("/dashboard/workout-plan", {
      state: {
        addedExercise: {
          id: selectedExercise.id,
          name: selectedExercise.name,
          setsAndReps: `${selectedExercise.sets} × ${selectedExercise.reps}`,
          target: `RPE ${selectedExercise.rpe}`,
          completed: false,
        },
      },
    });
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

      <main className="dashboard-main exercise-library-main">
        <header className="exercise-library-header">
          <div className="exercise-library-title">
            <button
              aria-label="Open navigation menu"
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              type="button"
            >
              <LuMenu size={18} />
            </button>
            <div>
              <h1>Exercise Library</h1>
              <p>Exercises from your AI-generated programs and your own entries.</p>
            </div>
          </div>
          <div className="exercise-library-actions">
            <button
              className="exercise-library-add-button"
              onClick={() => {
                setErrorMessage("");
                setIsCustomFormOpen((open) => !open);
              }}
              type="button"
            >
              Add your own
            </button>
            <button
              className="exercise-library-delete-button"
              disabled={selectedIds.size === 0 || isDeleting}
              onClick={() => void deleteSelectedExercises()}
              type="button"
            >
              {isDeleting
                ? "Deleting…"
                : `Delete selected${selectedIds.size ? ` (${selectedIds.size})` : ""}`}
            </button>
          </div>
        </header>

        {isCustomFormOpen && (
          <section aria-labelledby="custom-exercise-title" className="exercise-custom-form-card">
            <h2 id="custom-exercise-title">Add your own exercise</h2>
            <form onSubmit={saveCustomExercise}>
              <label>
                Name
                <input
                  maxLength={120}
                  onChange={(event) =>
                    setExerciseDraft({ ...exerciseDraft, name: event.target.value })
                  }
                  required
                  value={exerciseDraft.name}
                />
              </label>
              <label>
                Sets
                <input
                  min={1}
                  onChange={(event) =>
                    setExerciseDraft({ ...exerciseDraft, sets: event.target.value })
                  }
                  required
                  type="number"
                  value={exerciseDraft.sets}
                />
              </label>
              <label>
                Reps
                <input
                  maxLength={40}
                  onChange={(event) =>
                    setExerciseDraft({ ...exerciseDraft, reps: event.target.value })
                  }
                  placeholder="8-10"
                  required
                  value={exerciseDraft.reps}
                />
              </label>
              <label>
                RPE
                <input
                  max={10}
                  min={1}
                  onChange={(event) =>
                    setExerciseDraft({ ...exerciseDraft, rpe: event.target.value })
                  }
                  required
                  type="number"
                  value={exerciseDraft.rpe}
                />
              </label>
              <label className="exercise-custom-focus">
                Focus areas (comma-separated, optional)
                <input
                  onChange={(event) =>
                    setExerciseDraft({ ...exerciseDraft, focusAreas: event.target.value })
                  }
                  placeholder="Upper body, strength"
                  value={exerciseDraft.focusAreas}
                />
              </label>
              <div className="exercise-custom-form-actions">
                <button
                  className="exercise-library-delete-button"
                  onClick={() => setIsCustomFormOpen(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button className="exercise-library-add-button" disabled={isSaving} type="submit">
                  {isSaving ? "Saving…" : "Save exercise"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section aria-label="Search and filter exercises" className="exercise-library-filters">
          <label className="exercise-search">
            <LuSearch size={16} aria-hidden="true" />
            <span className="visually-hidden">Search exercises</span>
            <input
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by exercise or training focus..."
              value={query}
            />
          </label>
          <label className="exercise-filter-select">
            <span className="visually-hidden">Fitness level</span>
            <select onChange={(event) => setLevel(event.target.value)} value={level}>
              {levels.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </section>

        <nav aria-label="Training focus" className="exercise-category-tabs">
          {categories.map((item) => (
            <button
              aria-pressed={category === item}
              className={category === item ? "is-active" : ""}
              key={item}
              onClick={() => setCategory(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </nav>

        {errorMessage && (
          <p className="exercise-no-results" role="alert">{errorMessage}</p>
        )}
        {notice && <p className="exercise-library-notice" role="status">{notice}</p>}

        <div className="exercise-library-content">
          <section aria-label="Exercise library results" className="exercise-results-card">
            <header className="exercise-results-header">
              <h2>Exercise library</h2>
              <span>{visibleExercises.length} exercises</span>
            </header>

            <div className="exercise-results-table" role="table" aria-label="Available exercises">
              <div className="exercise-library-row exercise-library-table-heading" role="row">
                <span aria-hidden="true" />
                <span role="columnheader">Exercise</span>
                <span role="columnheader">Focus</span>
                <span role="columnheader">Level</span>
                <span aria-hidden="true" />
              </div>
              {visibleExercises.map((exercise) => (
                <div
                  className={`exercise-library-row exercise-library-item-row${selectedExercise?.id === exercise.id ? " is-selected" : ""}`}
                  key={exercise.id}
                  role="row"
                >
                  <span className="exercise-select-cell" role="cell">
                    <input
                      aria-label={`Select ${exercise.name}`}
                      checked={selectedIds.has(exercise.id)}
                      onChange={() => toggleExerciseSelection(exercise.id)}
                      type="checkbox"
                    />
                  </span>
                  <button
                    aria-pressed={selectedExercise?.id === exercise.id}
                    className="exercise-library-row-select"
                    onClick={() => setSelectedId(exercise.id)}
                    role="cell"
                    type="button"
                  >
                    <span className="exercise-result-name">
                      <LuDumbbell size={14} aria-hidden="true" />
                      <span>
                        <strong>{exercise.name}</strong>
                        <small>{exercise.focus_areas.join(" · ") || "General"}</small>
                      </span>
                    </span>
                  </button>
                  <span role="cell">{exercise.focus_areas[0] || "General"}</span>
                  <span role="cell">{exercise.fitness_level || "Not specified"}</span>
                  <span className="exercise-result-chevron" aria-hidden="true">›</span>
                </div>
              ))}
              {visibleExercises.length === 0 && (
                <p className="exercise-no-results" role={isLoading ? "status" : undefined}>
                  {isLoading
                    ? "Loading your exercise library…"
                    : exercises.length === 0
                      ? "Your library is empty. Generate a program or add your own exercise."
                      : "No exercises match these filters."}
                </p>
              )}
            </div>

            <footer className="exercise-results-footer">
              <span>
                Showing {visibleExercises.length} of {exercises.length} exercises
              </span>
              <button
                className="exercise-select-visible-button"
                disabled={visibleExercises.length === 0}
                onClick={toggleVisibleSelection}
                type="button"
              >
                {allVisibleSelected ? "Clear visible selection" : "Select all"}
              </button>
            </footer>
          </section>

          <aside className="exercise-detail-column">
            {selectedExercise ? (
              <section aria-label={`${selectedExercise.name} details`} className="exercise-detail-card">
                <span className="exercise-category-badge">
                  {selectedExercise.source === "custom" ? "Custom" : "AI generated"}
                </span>
                <h2>{selectedExercise.name}</h2>
                <p className="exercise-detail-muscles">
                  {selectedExercise.focus_areas.join(" · ") || "General training"}
                </p>

                <div className="exercise-workout-details">
                  <span>Suggested prescription</span>
                  <strong>
                    {selectedExercise.sets} × {selectedExercise.reps} · RPE {selectedExercise.rpe}
                  </strong>
                </div>

                <h3>About this exercise</h3>
                <p className="exercise-detail-muscles">
                  {selectedExercise.source === "custom"
                    ? "Added by you and saved in your personal library."
                    : "Added from an AI-generated program and saved in your personal library."}
                </p>

                <div className="exercise-detail-actions">
                  <button className="exercise-add-button" onClick={addToWorkout} type="button">
                    Add to workout
                  </button>
                </div>
              </section>
            ) : (
              <section className="exercise-detail-card exercise-empty-detail">
                <LuSearch size={22} aria-hidden="true" />
                <h2>No exercise selected</h2>
                <p>Generate and save a workout program to build your library.</p>
              </section>
            )}

            <section className="exercise-technique-tip">
              <div>
                <LuSparkles size={17} aria-hidden="true" />
                <h2>Technique comes first</h2>
              </div>
              <p>
                Choose a weight you can control through the full range of motion. Ask your coach for an alternative if needed.
              </p>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
