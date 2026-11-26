import { useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  LuDumbbell,
  LuMenu,
  LuSearch,
  LuSparkles,
} from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import { dashboardMockData } from "../../data/dashboard.mock";
import { getAuthUser } from "../auth/session";

type ExerciseCategory = "Upper body" | "Lower body" | "Core" | "Mobility";

type Exercise = {
  id: string;
  name: string;
  muscles: string;
  equipment: string;
  level: "Beginner" | "Intermediate";
  category: ExerciseCategory;
  setsAndReps: string;
  target: string;
  rest: string;
  instructions: string[];
};

const exercises: Exercise[] = [
  {
    id: "bench-press",
    name: "Barbell bench press",
    muscles: "Chest · Triceps · Shoulders",
    equipment: "Barbell",
    level: "Intermediate",
    category: "Upper body",
    setsAndReps: "4 × 8–10 reps",
    target: "60 kg",
    rest: "90 sec rest",
    instructions: [
      "Set your feet firmly and keep your upper back against the bench.",
      "Lower the bar with control toward your mid-chest.",
      "Press up smoothly, keeping your wrists stacked over your elbows.",
    ],
  },
  {
    id: "lat-pulldown",
    name: "Lat pulldown",
    muscles: "Back · Biceps",
    equipment: "Cable machine",
    level: "Beginner",
    category: "Upper body",
    setsAndReps: "3 × 10–12 reps",
    target: "45 kg",
    rest: "90 sec rest",
    instructions: [
      "Sit tall with your thighs secured under the pads.",
      "Pull the bar toward your upper chest and squeeze your shoulder blades.",
      "Return slowly until your arms are extended without shrugging.",
    ],
  },
  {
    id: "dumbbell-press",
    name: "Seated dumbbell press",
    muscles: "Shoulders · Triceps",
    equipment: "Dumbbells",
    level: "Intermediate",
    category: "Upper body",
    setsAndReps: "3 × 10 reps",
    target: "18 kg / side",
    rest: "60 sec rest",
    instructions: [
      "Sit upright with your feet flat and dumbbells at shoulder height.",
      "Brace your core and press the weights overhead.",
      "Lower the dumbbells slowly back to shoulder level.",
    ],
  },
  {
    id: "cable-row",
    name: "Cable row",
    muscles: "Back · Biceps",
    equipment: "Cable machine",
    level: "Beginner",
    category: "Upper body",
    setsAndReps: "3 × 12 reps",
    target: "40 kg",
    rest: "60 sec rest",
    instructions: [
      "Sit tall with a soft bend in your knees and a neutral spine.",
      "Pull the handle toward your waist, leading with your elbows.",
      "Extend your arms slowly without rounding your back.",
    ],
  },
  {
    id: "bicep-curl",
    name: "Dumbbell bicep curl",
    muscles: "Biceps",
    equipment: "Dumbbells",
    level: "Beginner",
    category: "Upper body",
    setsAndReps: "3 × 12 reps",
    target: "12 kg / side",
    rest: "60 sec rest",
    instructions: [
      "Stand tall with your elbows close to your sides.",
      "Curl the dumbbells without swinging your torso.",
      "Lower under control until your arms are almost straight.",
    ],
  },
  {
    id: "barbell-squat",
    name: "Barbell squat",
    muscles: "Quads · Glutes · Core",
    equipment: "Barbell",
    level: "Intermediate",
    category: "Lower body",
    setsAndReps: "4 × 8 reps",
    target: "50 kg",
    rest: "90 sec rest",
    instructions: [
      "Set the bar securely across your upper back and brace your core.",
      "Sit your hips down and back while keeping your whole foot grounded.",
      "Drive through the floor to stand, keeping your knees aligned with your toes.",
    ],
  },
  {
    id: "romanian-deadlift",
    name: "Romanian deadlift",
    muscles: "Hamstrings · Glutes",
    equipment: "Barbell",
    level: "Intermediate",
    category: "Lower body",
    setsAndReps: "3 × 10 reps",
    target: "45 kg",
    rest: "90 sec rest",
    instructions: [
      "Stand tall with the bar close to your thighs and a soft bend in your knees.",
      "Push your hips back as the bar travels down your legs.",
      "Drive your hips forward to return upright without rounding your back.",
    ],
  },
  {
    id: "dead-bug",
    name: "Dead bug",
    muscles: "Core · Abdominals",
    equipment: "Bodyweight",
    level: "Beginner",
    category: "Core",
    setsAndReps: "3 × 10 / side",
    target: "Bodyweight",
    rest: "45 sec rest",
    instructions: [
      "Lie on your back with your arms raised and knees bent over your hips.",
      "Brace your core and slowly extend opposite arm and leg.",
      "Keep your lower back gently pressed down as you alternate sides.",
    ],
  },
  {
    id: "worlds-greatest-stretch",
    name: "World's greatest stretch",
    muscles: "Hips · Hamstrings · Thoracic spine",
    equipment: "Bodyweight",
    level: "Beginner",
    category: "Mobility",
    setsAndReps: "2 × 5 / side",
    target: "Bodyweight",
    rest: "30 sec rest",
    instructions: [
      "Step into a long lunge and place one hand inside your front foot.",
      "Rotate your chest and reach the opposite arm toward the ceiling.",
      "Move slowly through each repetition and switch sides.",
    ],
  },
];

const categories: Array<"All exercises" | ExerciseCategory> = [
  "All exercises",
  "Upper body",
  "Lower body",
  "Core",
  "Mobility",
];

const equipmentOptions = [
  "All equipment",
  "Barbell",
  "Cable machine",
  "Dumbbells",
  "Bodyweight",
];

const levelOptions = ["All levels", "Beginner", "Intermediate"] as const;

export default function ExerciseLibraryPage() {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("All exercises");
  const [equipment, setEquipment] = useState<(typeof equipmentOptions)[number]>("All equipment");
  const [level, setLevel] = useState<(typeof levelOptions)[number]>("All levels");
  const [selectedId, setSelectedId] = useState(exercises[0].id);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [savedOnly, setSavedOnly] = useState(false);
  const user = getAuthUser();

  const visibleExercises = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return exercises.filter((exercise) => {
      const matchesQuery =
        !normalizedQuery ||
        `${exercise.name} ${exercise.muscles} ${exercise.equipment}`
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesCategory =
        category === "All exercises" || exercise.category === category;
      const matchesEquipment =
        equipment === "All equipment" || exercise.equipment === equipment;
      const matchesLevel = level === "All levels" || exercise.level === level;
      const matchesSaved = !savedOnly || savedIds.has(exercise.id);
      return (
        matchesQuery &&
        matchesCategory &&
        matchesEquipment &&
        matchesLevel &&
        matchesSaved
      );
    });
  }, [category, equipment, level, query, savedIds, savedOnly]);

  const selectedExercise =
    visibleExercises.find((exercise) => exercise.id === selectedId) ??
    visibleExercises[0] ??
    null;

  if (!user) {
    return <Navigate to="/" replace />;
  }

  function handleNavigation(label: string) {
    if (label === "Dashboard") {
      navigate("/dashboard");
    } else if (label === "AI Coach Chat") {
      navigate("/dashboard/chat");
    } else if (label === "Workout Plan") {
      navigate("/dashboard/workout-plan");
    } else if (label === "Nutrition & Macros") {
      navigate("/dashboard/nutrition");
    } else if (label === "My Profile") {
      navigate("/dashboard/profile");
    } else if (label === "Settings") {
      navigate("/dashboard/settings");
    } else if (label === "Progress Analytics") {
      navigate("/dashboard/analytics");
    }
  }

  function toggleSaved(exerciseId: string) {
    setSavedIds((current) => {
      const next = new Set(current);
      if (next.has(exerciseId)) {
        next.delete(exerciseId);
      } else {
        next.add(exerciseId);
      }
      return next;
    });
  }

  function addToWorkout() {
    if (!selectedExercise) return;
    navigate("/dashboard/workout-plan", {
      state: {
        addedExercise: {
          id: selectedExercise.id,
          name: selectedExercise.name,
          setsAndReps: selectedExercise.setsAndReps.replace(" reps", ""),
          target: selectedExercise.target,
          completed: false,
        },
      },
    });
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
              <p>Find the right movement for every goal.</p>
            </div>
          </div>
          <button
            className={`saved-exercises-button${savedOnly ? " is-active" : ""}`}
            onClick={() => setSavedOnly((current) => !current)}
            type="button"
          >
            {savedOnly ? "All exercises" : "My saved exercises"}
          </button>
        </header>

        <section aria-label="Search and filter exercises" className="exercise-library-filters">
          <label className="exercise-search">
            <LuSearch size={16} aria-hidden="true" />
            <span className="visually-hidden">Search exercises</span>
            <input
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by exercise, muscle group or equipment..."
              value={query}
            />
          </label>
          <label className="exercise-filter-select">
            <span className="visually-hidden">Equipment</span>
            <select
              onChange={(event) =>
                setEquipment(event.target.value as (typeof equipmentOptions)[number])
              }
              value={equipment}
            >
              {equipmentOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label className="exercise-filter-select">
            <span className="visually-hidden">Level</span>
            <select
              onChange={(event) =>
                setLevel(event.target.value as (typeof levelOptions)[number])
              }
              value={level}
            >
              {levelOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </section>

        <nav aria-label="Exercise categories" className="exercise-category-tabs">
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

        <div className="exercise-library-content">
          <section aria-label="Exercise library results" className="exercise-results-card">
            <header className="exercise-results-header">
              <h2>Exercise library</h2>
              <span>{visibleExercises.length} exercises</span>
            </header>

            <div className="exercise-results-table" role="table" aria-label="Available exercises">
              <div className="exercise-library-row exercise-library-table-heading" role="row">
                <span role="columnheader">Exercise</span>
                <span role="columnheader">Equipment</span>
                <span role="columnheader">Level</span>
                <span aria-hidden="true" />
              </div>
              {visibleExercises.map((exercise) => (
                <button
                  aria-pressed={selectedExercise?.id === exercise.id}
                  className={`exercise-library-row${selectedExercise?.id === exercise.id ? " is-selected" : ""}`}
                  key={exercise.id}
                  onClick={() => setSelectedId(exercise.id)}
                  role="row"
                  type="button"
                >
                  <span className="exercise-result-name" role="cell">
                    <LuDumbbell size={14} aria-hidden="true" />
                    <span>
                      <strong>{exercise.name}</strong>
                      <small>{exercise.muscles}</small>
                    </span>
                  </span>
                  <span role="cell">{exercise.equipment}</span>
                  <span role="cell">{exercise.level}</span>
                  <span className="exercise-result-chevron" aria-hidden="true">›</span>
                </button>
              ))}
              {visibleExercises.length === 0 && (
                <p className="exercise-no-results">
                  {savedOnly && savedIds.size === 0
                    ? "You haven't saved any exercises yet."
                    : "No exercises match these filters."}
                </p>
              )}
            </div>

            <footer className="exercise-results-footer">
              <span>
                Showing {visibleExercises.length} of {exercises.length} exercises
              </span>
              <span>Curated for your training</span>
            </footer>
          </section>

          <aside className="exercise-detail-column">
            {selectedExercise ? (
              <section aria-label={`${selectedExercise.name} details`} className="exercise-detail-card">
                <span className="exercise-category-badge">{selectedExercise.category}</span>
                <h2>{selectedExercise.name}</h2>
                <p className="exercise-detail-muscles">{selectedExercise.muscles}</p>

                <div className="exercise-workout-details">
                  <span>In today’s workout</span>
                  <strong>
                    {selectedExercise.setsAndReps} · {selectedExercise.target} · {selectedExercise.rest}
                  </strong>
                </div>

                <h3>How to perform</h3>
                <ol className="exercise-instructions">
                  {selectedExercise.instructions.map((instruction) => (
                    <li key={instruction}>{instruction}</li>
                  ))}
                </ol>

                <div className="exercise-detail-actions">
                  <button className="exercise-add-button" onClick={addToWorkout} type="button">
                    Add to workout
                  </button>
                  <button
                    aria-pressed={savedIds.has(selectedExercise.id)}
                    className={`exercise-save-button${savedIds.has(selectedExercise.id) ? " is-saved" : ""}`}
                    onClick={() => toggleSaved(selectedExercise.id)}
                    type="button"
                  >
                    {savedIds.has(selectedExercise.id) ? "Saved" : "Save"}
                  </button>
                </div>
              </section>
            ) : (
              <section className="exercise-detail-card exercise-empty-detail">
                <LuSearch size={22} aria-hidden="true" />
                <h2>No exercise selected</h2>
                <p>Adjust your filters or search for a movement.</p>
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
