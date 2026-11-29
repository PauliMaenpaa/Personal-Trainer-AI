import { requestAuthenticatedJson } from "./authenticated";

export interface PlannedMeal {
  meal_type: "Breakfast" | "Lunch" | "Dinner" | "Snack";
  name: string;
  description: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface WeeklyMealPlan {
  title: string;
  goal: string;
  daily_calories: number;
  dietary_preferences: string;
  foods_to_avoid: string;
  days: {
    day: string;
    meals: PlannedMeal[];
  }[];
  instructions: string;
}

export interface SavedMealPlan {
  id: string;
  plan: WeeklyMealPlan;
  created_at: string;
  updated_at: string;
}

export async function getMealPlans(): Promise<SavedMealPlan[]> {
  const response = await requestAuthenticatedJson<{
    meal_plans: SavedMealPlan[];
  }>("/api/meal-plans");
  return response.meal_plans;
}

export async function generateWeeklyMealPlan(input: {
  goal: string;
  daily_calories: number;
  dietary_preferences: string;
  foods_to_avoid: string;
}): Promise<SavedMealPlan> {
  const response = await requestAuthenticatedJson<{
    meal_plan: SavedMealPlan;
  }>("/api/meal-plans/generate", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.meal_plan;
}

export async function deleteMealPlan(id: string): Promise<void> {
  await requestAuthenticatedJson<{ message: string }>(
    `/api/meal-plans/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}
