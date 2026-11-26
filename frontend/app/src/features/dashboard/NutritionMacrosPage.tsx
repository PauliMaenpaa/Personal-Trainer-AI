import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  LuDroplet,
  LuMenu,
  LuPlus,
  LuSparkles,
  LuUtensils,
} from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import { dashboardMockData } from "../../data/dashboard.mock";
import { getAuthUser } from "../auth/session";

type Meal = {
  id: number;
  name: string;
  description: string;
  time: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

type NutritionTargets = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

const initialMeals: Meal[] = [
  {
    id: 1,
    name: "Breakfast",
    description: "Greek yogurt, oats & berries",
    time: "7:30 AM",
    calories: 450,
    protein: 30,
    carbs: 60,
    fat: 10,
  },
  {
    id: 2,
    name: "Lunch",
    description: "Grilled chicken, rice & avocado",
    time: "12:15 PM",
    calories: 640,
    protein: 50,
    carbs: 65,
    fat: 20,
  },
  {
    id: 3,
    name: "Snack",
    description: "Protein smoothie & fruit",
    time: "3:00 PM",
    calories: 210,
    protein: 20,
    carbs: 30,
    fat: 3,
  },
  {
    id: 4,
    name: "Dinner",
    description: "Salmon, quinoa & vegetables",
    time: "6:30 PM",
    calories: 550,
    protein: 40,
    carbs: 55,
    fat: 17,
  },
];

const initialTargets: NutritionTargets = {
  calories: 2200,
  protein: 160,
  carbs: 255,
  fat: 60,
};

const emptyMeal = {
  name: "",
  description: "",
  calories: "",
  protein: "",
  carbs: "",
  fat: "",
};

export default function NutritionMacrosPage() {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [meals, setMeals] = useState(initialMeals);
  const [targets, setTargets] = useState(initialTargets);
  const [waterMl, setWaterMl] = useState(1750);
  const [mealDialogOpen, setMealDialogOpen] = useState(false);
  const [targetsDialogOpen, setTargetsDialogOpen] = useState(false);
  const [mealDraft, setMealDraft] = useState(emptyMeal);
  const [targetDraft, setTargetDraft] = useState(initialTargets);
  const user = getAuthUser();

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
    } else if (label === "Exercise Library") {
      navigate("/dashboard/exercise-library");
    } else if (label === "My Profile") {
      navigate("/dashboard/profile");
    } else if (label === "Settings") {
      navigate("/dashboard/settings");
    } else if (label === "Progress Analytics") {
      navigate("/dashboard/analytics");
    }
  }

  function openTargetsDialog() {
    setTargetDraft(targets);
    setTargetsDialogOpen(true);
  }

  function saveTargets(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTargets(targetDraft);
    setTargetsDialogOpen(false);
  }

  function addMeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now = new Date();
    setMeals((current) => [
      ...current,
      {
        id: Date.now(),
        name: mealDraft.name.trim(),
        description: mealDraft.description.trim() || "Meal added today",
        time: new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
        }).format(now),
        calories: Number(mealDraft.calories),
        protein: Number(mealDraft.protein),
        carbs: Number(mealDraft.carbs),
        fat: Number(mealDraft.fat),
      },
    ]);
    setMealDraft(emptyMeal);
    setMealDialogOpen(false);
  }

  const totals = meals.reduce(
    (sum, meal) => ({
      calories: sum.calories + meal.calories,
      protein: sum.protein + meal.protein,
      carbs: sum.carbs + meal.carbs,
      fat: sum.fat + meal.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  const caloriePercent = Math.min(Math.round((totals.calories / targets.calories) * 100), 100);
  const waterGoalMl = 2500;
  const waterRemaining = Math.max(waterGoalMl - waterMl, 0);

  const nutrientCards = [
    { label: "Calories", value: totals.calories.toLocaleString(), target: targets.calories.toLocaleString(), unit: "kcal", remaining: `${Math.max(targets.calories - totals.calories, 0)} kcal remaining`, percent: (totals.calories / targets.calories) * 100 },
    { label: "Protein", value: `${totals.protein} g`, target: `${targets.protein} g`, unit: "", remaining: `${Math.max(targets.protein - totals.protein, 0)} g remaining`, percent: (totals.protein / targets.protein) * 100 },
    { label: "Carbohydrates", value: `${totals.carbs} g`, target: `${targets.carbs} g`, unit: "", remaining: `${Math.max(targets.carbs - totals.carbs, 0)} g remaining`, percent: (totals.carbs / targets.carbs) * 100 },
    { label: "Fat", value: `${totals.fat} g`, target: `${targets.fat} g`, unit: "", remaining: `${Math.max(targets.fat - totals.fat, 0)} g remaining`, percent: (totals.fat / targets.fat) * 100 },
  ];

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

      <main className="dashboard-main nutrition-page-main">
        <header className="nutrition-page-header">
          <div className="nutrition-page-title">
            <button
              aria-label="Open navigation menu"
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              type="button"
            >
              <LuMenu size={18} />
            </button>
            <div>
              <h1>Nutrition &amp; Macros</h1>
              <p>Fuel your training. Build better habits.</p>
            </div>
          </div>
          <button
            className="nutrition-log-meal-button"
            onClick={() => setMealDialogOpen(true)}
            type="button"
          >
            <LuPlus size={15} aria-hidden="true" />
            Log a meal
          </button>
        </header>

        <section aria-label="Today's nutrition totals" className="nutrient-card-grid">
          {nutrientCards.map((nutrient) => (
            <article className="nutrient-card" key={nutrient.label}>
              <span>{nutrient.label}</span>
              <div className="nutrient-card-values">
                <strong>{nutrient.value}</strong>
                <small>/ {nutrient.target} {nutrient.unit}</small>
              </div>
              <div
                aria-label={`${Math.min(Math.round(nutrient.percent), 100)} percent of ${nutrient.label} goal`}
                className="nutrient-progress"
                role="progressbar"
                aria-valuenow={Math.min(Math.round(nutrient.percent), 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span style={{ width: `${Math.min(nutrient.percent, 100)}%` }} />
              </div>
              <small className="nutrient-remaining">{nutrient.remaining}</small>
            </article>
          ))}
        </section>

        <div className="nutrition-main-grid">
          <section aria-label="Today's food diary" className="food-diary-section">
            <header className="food-diary-header">
              <h2>Today’s food diary</h2>
              <div className="food-diary-controls">
                <button className="nutrition-date-button" type="button">
                  Sunday, Nov 15
                </button>
                <button className="nutrition-targets-button" onClick={openTargetsDialog} type="button">
                  Edit targets
                </button>
              </div>
            </header>

            <div className="food-diary-card">
              {meals.map((meal) => (
                <article className="meal-row" key={meal.id}>
                  <span className="meal-icon" aria-hidden="true">
                    <LuUtensils size={15} />
                  </span>
                  <div className="meal-description">
                    <strong>{meal.name}</strong>
                    <span>{meal.description}</span>
                  </div>
                  <time>{meal.time}</time>
                  <div className="meal-nutrition">
                    <strong>{meal.calories} kcal</strong>
                    <span>P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside className="nutrition-side-column">
            <section className="hydration-card">
              <div className="hydration-heading">
                <LuDroplet size={17} aria-hidden="true" />
                <h2>Hydration</h2>
              </div>
              <div className="hydration-volume">
                <strong>{(waterMl / 1000).toFixed(2).replace(/0$/, "")} L</strong>
                <span>/ {(waterGoalMl / 1000).toFixed(1)} L daily goal</span>
              </div>
              <div aria-label={`${Math.round((waterMl / waterGoalMl) * 100)} percent of water goal`} className="hydration-progress">
                {Array.from({ length: 10 }, (_, index) => (
                  <span
                    className={index < Math.ceil((waterMl / waterGoalMl) * 10) ? "is-filled" : ""}
                    key={index}
                  />
                ))}
              </div>
              <div className="hydration-card-footer">
                <span>{waterRemaining ? `${waterRemaining} ml to go` : "Daily goal reached"}</span>
                <button
                  disabled={waterRemaining === 0}
                  onClick={() => setWaterMl((current) => Math.min(current + 250, waterGoalMl))}
                  type="button"
                >
                  <LuPlus size={12} aria-hidden="true" />
                  250 ml
                </button>
              </div>
            </section>

            <section className="nutrition-coach-tip">
              <div>
                <LuSparkles size={17} aria-hidden="true" />
                <h2>Finish the day strong</h2>
              </div>
              <p>
                {Math.max(targets.protein - totals.protein, 0) > 0
                  ? `You're close to your protein goal. A protein-rich snack can help you reach your target and support recovery.`
                  : "You’ve reached your protein target. Keep nourishing your recovery and stay hydrated."}
              </p>
              <button
                onClick={() =>
                  navigate("/dashboard/chat", {
                    state: { prompt: "Can you suggest a high-protein snack for today?" },
                  })
                }
                type="button"
              >
                Ask your coach for snack ideas →
              </button>
            </section>
          </aside>
        </div>

        <section aria-label="Nutrition consistency summary" className="nutrition-summary-card">
          <div className="nutrition-summary-message">
            <strong>Consistency over perfection</strong>
            <span>Small habits, stronger results.</span>
          </div>
          <div>
            <strong>{meals.length} meals</strong>
            <span>Logged today</span>
          </div>
          <div>
            <strong>{caloriePercent}%</strong>
            <span>Daily calories reached</span>
          </div>
          <div>
            <strong>{Math.max(targets.protein - totals.protein, 0)} g</strong>
            <span>Protein left to target</span>
          </div>
        </section>
      </main>

      {mealDialogOpen && (
        <div
          className="nutrition-modal-backdrop"
          onClick={() => setMealDialogOpen(false)}
          role="presentation"
        >
          <form
            aria-labelledby="log-meal-title"
            aria-modal="true"
            className="nutrition-dialog"
            onClick={(event) => event.stopPropagation()}
            onSubmit={addMeal}
            role="dialog"
          >
            <h2 id="log-meal-title">Log a meal</h2>
            <label htmlFor="meal-name">Meal name</label>
            <input
              autoFocus
              id="meal-name"
              onChange={(event) => setMealDraft({ ...mealDraft, name: event.target.value })}
              placeholder="e.g. Afternoon snack"
              required
              value={mealDraft.name}
            />
            <label htmlFor="meal-description">What did you have?</label>
            <input
              id="meal-description"
              onChange={(event) => setMealDraft({ ...mealDraft, description: event.target.value })}
              placeholder="Foods or ingredients"
              value={mealDraft.description}
            />
            <div className="nutrition-dialog-macros">
              {(["calories", "protein", "carbs", "fat"] as const).map((field) => (
                <div key={field}>
                  <label htmlFor={`meal-${field}`}>{field === "carbs" ? "Carbs (g)" : `${field[0].toUpperCase()}${field.slice(1)}${field === "calories" ? " (kcal)" : " (g)"}`}</label>
                  <input
                    id={`meal-${field}`}
                    min={0}
                    onChange={(event) =>
                      setMealDraft({ ...mealDraft, [field]: event.target.value })
                    }
                    required
                    type="number"
                    value={mealDraft[field]}
                  />
                </div>
              ))}
            </div>
            <div className="nutrition-dialog-actions">
              <button onClick={() => setMealDialogOpen(false)} type="button">Cancel</button>
              <button type="submit">Add meal</button>
            </div>
          </form>
        </div>
      )}

      {targetsDialogOpen && (
        <div
          className="nutrition-modal-backdrop"
          onClick={() => setTargetsDialogOpen(false)}
          role="presentation"
        >
          <form
            aria-labelledby="nutrition-targets-title"
            aria-modal="true"
            className="nutrition-dialog"
            onClick={(event) => event.stopPropagation()}
            onSubmit={saveTargets}
            role="dialog"
          >
            <h2 id="nutrition-targets-title">Edit daily targets</h2>
            <p>Set nutrition goals that work for your training.</p>
            <div className="nutrition-dialog-macros">
              {(["calories", "protein", "carbs", "fat"] as const).map((field) => (
                <div key={field}>
                  <label htmlFor={`target-${field}`}>{field === "carbs" ? "Carbohydrates (g)" : `${field[0].toUpperCase()}${field.slice(1)}${field === "calories" ? " (kcal)" : " (g)"}`}</label>
                  <input
                    id={`target-${field}`}
                    min={1}
                    onChange={(event) =>
                      setTargetDraft({ ...targetDraft, [field]: Number(event.target.value) })
                    }
                    required
                    type="number"
                    value={targetDraft[field]}
                  />
                </div>
              ))}
            </div>
            <div className="nutrition-dialog-actions">
              <button onClick={() => setTargetsDialogOpen(false)} type="button">Cancel</button>
              <button type="submit">Save targets</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
