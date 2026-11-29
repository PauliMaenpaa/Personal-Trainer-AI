import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuDroplet,
  LuMenu,
  LuPencil,
  LuPlus,
  LuSparkles,
  LuTrash2,
  LuUtensils,
} from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import { useAuthUser } from "../auth/RequireAuth";
import {
  createNutritionLog,
  deleteNutritionLog,
  getNutritionLogs,
  updateNutritionLog,
  type NutritionLog,
} from "../../api/tracking";
import {
  deleteMealPlan,
  generateWeeklyMealPlan,
  getMealPlans,
  type PlannedMeal,
  type SavedMealPlan,
} from "../../api/mealPlans";

type NutritionTargets = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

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

const initialMealPlanDraft = {
  goal: "Balanced nutrition to support my training",
  dietaryPreferences: "",
  foodsToAvoid: "",
};

function localDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function NutritionMacrosPage() {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [meals, setMeals] = useState<NutritionLog[]>([]);
  const [selectedDate, setSelectedDate] = useState(() => localDateValue(new Date()));
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [targets, setTargets] = useState(initialTargets);
  const [waterMl, setWaterMl] = useState(1750);
  const [mealDialogOpen, setMealDialogOpen] = useState(false);
  const [targetsDialogOpen, setTargetsDialogOpen] = useState(false);
  const [mealDraft, setMealDraft] = useState(emptyMeal);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [targetDraft, setTargetDraft] = useState(initialTargets);
  const [mealPlans, setMealPlans] = useState<SavedMealPlan[]>([]);
  const [selectedMealPlanId, setSelectedMealPlanId] = useState("");
  const [mealPlanDialogOpen, setMealPlanDialogOpen] = useState(false);
  const [isGeneratingMealPlan, setIsGeneratingMealPlan] = useState(false);
  const [isDeletingMealPlan, setIsDeletingMealPlan] = useState(false);
  const [mealPlanDraft, setMealPlanDraft] = useState(initialMealPlanDraft);
  const [dailyCaloriesDraft, setDailyCaloriesDraft] = useState("2200");
  const user = useAuthUser();

  const selectedMealPlan =
    mealPlans.find((mealPlan) => mealPlan.id === selectedMealPlanId) ?? null;

  useEffect(() => {
    let active = true;
    getNutritionLogs()
      .then((entries) => {
        if (active) setMeals(entries);
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Nutrition entries could not be loaded.",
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
    let active = true;
    getMealPlans()
      .then((savedPlans) => {
        if (!active) return;
        setMealPlans(savedPlans);
        setSelectedMealPlanId((current) =>
          savedPlans.some((mealPlan) => mealPlan.id === current)
            ? current
            : savedPlans[0]?.id ?? "",
        );
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Saved meal plans could not be loaded.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function openTargetsDialog() {
    setTargetDraft(targets);
    setTargetsDialogOpen(true);
  }

  function saveTargets(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTargets(targetDraft);
    setTargetsDialogOpen(false);
  }

  function openMealPlanDialog() {
    setDailyCaloriesDraft(String(targets.calories));
    setMealPlanDialogOpen(true);
    setErrorMessage("");
  }

  async function createWeeklyMealPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsGeneratingMealPlan(true);
    setErrorMessage("");
    setNotice("");
    try {
      const created = await generateWeeklyMealPlan({
        goal: mealPlanDraft.goal.trim(),
        daily_calories: Number(dailyCaloriesDraft),
        dietary_preferences: mealPlanDraft.dietaryPreferences.trim(),
        foods_to_avoid: mealPlanDraft.foodsToAvoid.trim(),
      });
      setMealPlans((current) => [created, ...current]);
      setSelectedMealPlanId(created.id);
      setMealPlanDialogOpen(false);
      setNotice("Your weekly meal plan was generated and saved.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The weekly meal plan could not be generated.",
      );
    } finally {
      setIsGeneratingMealPlan(false);
    }
  }

  async function removeSelectedMealPlan() {
    if (!selectedMealPlan || isDeletingMealPlan) return;
    setIsDeletingMealPlan(true);
    setErrorMessage("");
    setNotice("");
    try {
      await deleteMealPlan(selectedMealPlan.id);
      const remainingPlans = mealPlans.filter(
        (mealPlan) => mealPlan.id !== selectedMealPlan.id,
      );
      setMealPlans(remainingPlans);
      setSelectedMealPlanId(remainingPlans[0]?.id ?? "");
      setNotice("Weekly meal plan deleted.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The weekly meal plan could not be deleted.",
      );
    } finally {
      setIsDeletingMealPlan(false);
    }
  }

  function openNewMealDialog() {
    setMealDraft(emptyMeal);
    setEditingMealId(null);
    setMealDialogOpen(true);
  }

  function openPlannedMealDialog(meal: PlannedMeal) {
    setMealDraft({
      name: meal.name,
      description: meal.description,
      calories: String(meal.calories),
      protein: String(meal.protein_g),
      carbs: String(meal.carbs_g),
      fat: String(meal.fat_g),
    });
    setEditingMealId(null);
    setErrorMessage("");
    setNotice("");
    setMealDialogOpen(true);
  }

  function openEditMealDialog(meal: NutritionLog) {
    setMealDraft({
      name: meal.meal_name,
      description: meal.description,
      calories: String(meal.calories),
      protein: String(meal.protein_g),
      carbs: String(meal.carbs_g),
      fat: String(meal.fat_g),
    });
    setEditingMealId(meal.id);
    setMealDialogOpen(true);
  }

  async function saveMeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage("");
    const input = {
      meal_name: mealDraft.name.trim(),
      description: mealDraft.description.trim(),
      calories: Number(mealDraft.calories),
      protein_g: Number(mealDraft.protein),
      carbs_g: Number(mealDraft.carbs),
      fat_g: Number(mealDraft.fat),
    };
    try {
      if (editingMealId) {
        const updated = await updateNutritionLog(editingMealId, input);
        setMeals((current) =>
          current.map((meal) => (meal.id === updated.id ? updated : meal)),
        );
        setNotice("Meal updated.");
      } else {
        const created = await createNutritionLog(input);
        setMeals((current) => [created, ...current]);
        setNotice("Meal saved.");
      }
      setMealDraft(emptyMeal);
      setEditingMealId(null);
      setMealDialogOpen(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The meal could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function removeMeal(meal: NutritionLog) {
    setErrorMessage("");
    try {
      await deleteNutritionLog(meal.id);
      setMeals((current) => current.filter((entry) => entry.id !== meal.id));
      setNotice("Meal deleted.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The meal could not be deleted.",
      );
    }
  }

  const selectedMeals = meals.filter(
    (meal) => localDateValue(new Date(meal.created_at)) === selectedDate,
  );
  const totals = selectedMeals.reduce(
    (sum, meal) => ({
      calories: sum.calories + meal.calories,
      protein: sum.protein + meal.protein_g,
      carbs: sum.carbs + meal.carbs_g,
      fat: sum.fat + meal.fat_g,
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
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        user={user}
      />

      <main className="dashboard-main nutrition-page-main">
        {errorMessage && (
          <p className="dashboard-notice is-error" role="alert">{errorMessage}</p>
        )}
        {notice && <p className="dashboard-notice" role="status">{notice}</p>}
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
          <div className="nutrition-header-actions">
            <button
              className="nutrition-generate-plan-button"
              onClick={openMealPlanDialog}
              type="button"
            >
              <LuSparkles size={15} aria-hidden="true" />
              Generate weekly plan
            </button>
            <button
              className="nutrition-log-meal-button"
              onClick={openNewMealDialog}
              type="button"
            >
              <LuPlus size={15} aria-hidden="true" />
              Log a meal
            </button>
          </div>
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

        {selectedMealPlan && (
          <section aria-labelledby="weekly-meal-plan-title" className="weekly-meal-plan-card">
            <header className="weekly-meal-plan-header">
              <div>
                <h2 id="weekly-meal-plan-title">{selectedMealPlan.plan.title}</h2>
                <p>
                  7-day plan · {selectedMealPlan.plan.daily_calories.toLocaleString()} kcal/day ·{" "}
                  {selectedMealPlan.plan.goal}
                </p>
              </div>
              <div className="weekly-meal-plan-header-actions">
                {mealPlans.length > 1 && (
                  <label>
                    <span className="visually-hidden">Choose a saved meal plan</span>
                    <select
                      onChange={(event) => setSelectedMealPlanId(event.target.value)}
                      value={selectedMealPlanId}
                    >
                      {mealPlans.map((mealPlan) => (
                        <option key={mealPlan.id} value={mealPlan.id}>
                          {mealPlan.plan.title} · {new Date(mealPlan.created_at).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <button
                  aria-label={`Delete ${selectedMealPlan.plan.title}`}
                  className="weekly-meal-plan-delete"
                  disabled={isDeletingMealPlan}
                  onClick={() => void removeSelectedMealPlan()}
                  type="button"
                >
                  <LuTrash2 size={14} aria-hidden="true" />
                  {isDeletingMealPlan ? "Deleting…" : "Delete plan"}
                </button>
              </div>
            </header>
            <div className="weekly-meal-plan-days">
              {selectedMealPlan.plan.days.map((day) => (
                <article className="weekly-meal-plan-day" key={day.day}>
                  <h3>{day.day}</h3>
                  {day.meals.map((meal) => (
                    <div className="weekly-planned-meal" key={`${day.day}-${meal.meal_type}`}>
                      <div>
                        <span>{meal.meal_type}</span>
                        <strong>{meal.name}</strong>
                        <p>{meal.description}</p>
                      </div>
                      <small>
                        {meal.calories} kcal · P {meal.protein_g}g · C {meal.carbs_g}g · F {meal.fat_g}g
                      </small>
                      <button
                        aria-label={`Add ${meal.name} to food diary`}
                        className="weekly-planned-meal-log-button"
                        onClick={() => openPlannedMealDialog(meal)}
                        type="button"
                      >
                        Log meal
                      </button>
                    </div>
                  ))}
                </article>
              ))}
            </div>
            <p className="weekly-meal-plan-note">{selectedMealPlan.plan.instructions}</p>
          </section>
        )}

        <div className="nutrition-main-grid">
          <section aria-label="Today's food diary" className="food-diary-section">
            <header className="food-diary-header">
              <h2>Food diary</h2>
              <div className="food-diary-controls">
                <input
                  aria-label="Food diary date"
                  className="nutrition-date-button"
                  onChange={(event) => setSelectedDate(event.target.value)}
                  type="date"
                  value={selectedDate}
                />
                <button className="nutrition-targets-button" onClick={openTargetsDialog} type="button">
                  Edit targets
                </button>
              </div>
            </header>

            <div className="food-diary-card">
              {isLoading ? (
                <p role="status">Loading saved meals…</p>
              ) : selectedMeals.length === 0 ? (
                <p>No meals saved for this date yet.</p>
              ) : selectedMeals.map((meal) => (
                <article className="meal-row" key={meal.id}>
                  <span className="meal-icon" aria-hidden="true">
                    <LuUtensils size={15} />
                  </span>
                  <div className="meal-description">
                    <strong>{meal.meal_name}</strong>
                    <span>{meal.description}</span>
                  </div>
                  <time>
                    {new Intl.DateTimeFormat("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    }).format(new Date(meal.created_at))}
                  </time>
                  <div className="meal-nutrition">
                    <strong>{meal.calories} kcal</strong>
                    <span>P {meal.protein_g}g · C {meal.carbs_g}g · F {meal.fat_g}g</span>
                  </div>
                  <div className="meal-row-actions">
                    <button
                      aria-label={`Edit ${meal.meal_name}`}
                      onClick={() => openEditMealDialog(meal)}
                      type="button"
                    >
                      <LuPencil size={14} />
                    </button>
                    <button
                      aria-label={`Delete ${meal.meal_name}`}
                      onClick={() => void removeMeal(meal)}
                      type="button"
                    >
                      <LuTrash2 size={14} />
                    </button>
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
            <strong>{selectedMeals.length} meals</strong>
            <span>Logged on {selectedDate}</span>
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
            onSubmit={saveMeal}
            role="dialog"
          >
            <h2 id="log-meal-title">{editingMealId ? "Edit meal" : "Log a meal"}</h2>
            <p className="nutrition-dialog-hint">
              Review the planned values and adjust them to match what you actually ate.
            </p>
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
              <button disabled={isSaving} type="submit">
                {isSaving ? "Saving…" : editingMealId ? "Save changes" : "Add meal"}
              </button>
            </div>
          </form>
        </div>
      )}

      {mealPlanDialogOpen && (
        <div
          className="nutrition-modal-backdrop"
          onClick={() => setMealPlanDialogOpen(false)}
          role="presentation"
        >
          <form
            aria-labelledby="generate-meal-plan-title"
            aria-modal="true"
            className="nutrition-dialog meal-plan-dialog"
            onClick={(event) => event.stopPropagation()}
            onSubmit={createWeeklyMealPlan}
            role="dialog"
          >
            <h2 id="generate-meal-plan-title">Generate a weekly meal plan</h2>
            <p>Gemini creates seven days of meals using your goal and preferences.</p>
            <label htmlFor="meal-plan-goal">Nutrition goal</label>
            <input
              id="meal-plan-goal"
              maxLength={200}
              onChange={(event) =>
                setMealPlanDraft({ ...mealPlanDraft, goal: event.target.value })
              }
              required
              value={mealPlanDraft.goal}
            />
            <label htmlFor="meal-plan-calories">Daily calorie target</label>
            <input
              id="meal-plan-calories"
              max={6000}
              min={1200}
              onChange={(event) => setDailyCaloriesDraft(event.target.value)}
              required
              type="number"
              value={dailyCaloriesDraft}
            />
            <label htmlFor="meal-plan-preferences">Dietary preferences (optional)</label>
            <textarea
              id="meal-plan-preferences"
              maxLength={300}
              onChange={(event) =>
                setMealPlanDraft({
                  ...mealPlanDraft,
                  dietaryPreferences: event.target.value,
                })
              }
              placeholder="e.g. vegetarian"
              value={mealPlanDraft.dietaryPreferences}
            />
            <label htmlFor="meal-plan-avoid">Allergies or foods to avoid (optional)</label>
            <textarea
              id="meal-plan-avoid"
              maxLength={300}
              onChange={(event) =>
                setMealPlanDraft({ ...mealPlanDraft, foodsToAvoid: event.target.value })
              }
              placeholder="List ingredients the plan must exclude"
              value={mealPlanDraft.foodsToAvoid}
            />
            <p className="meal-plan-disclaimer">
              General meal ideas only, not medical nutrition advice. Verify food labels for
              allergens and consult a qualified professional for medical dietary needs.
            </p>
            <div className="nutrition-dialog-actions">
              <button onClick={() => setMealPlanDialogOpen(false)} type="button">Cancel</button>
              <button disabled={isGeneratingMealPlan} type="submit">
                {isGeneratingMealPlan ? "Generating…" : "Generate plan"}
              </button>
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
