import type { GeneratedWorkoutPlan } from "./ai";
import { requestAuthenticatedJson } from "./authenticated";

export interface SavedWorkoutPlan {
  id: string;
  plan: GeneratedWorkoutPlan;
  completed_exercises: string[];
  created_at: string;
  updated_at: string;
}

export async function getWorkoutPlans(): Promise<SavedWorkoutPlan[]> {
  const response = await requestAuthenticatedJson<{
    workout_plans: SavedWorkoutPlan[];
  }>("/api/workouts/my-plans");
  return response.workout_plans;
}

export async function createWorkoutPlan(input: {
  goal: string;
  fitness_level: string;
  days_per_week: number;
}): Promise<SavedWorkoutPlan> {
  const response = await requestAuthenticatedJson<{
    plan_record: SavedWorkoutPlan;
  }>("/api/workouts/generate", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.plan_record;
}

export async function updateWorkoutPlan(
  id: string,
  changes: Partial<
    Pick<
      GeneratedWorkoutPlan,
      "goal" | "fitness_level" | "days_per_week" | "schedule"
    >
  >,
): Promise<SavedWorkoutPlan> {
  const response = await requestAuthenticatedJson<{
    plan_record: SavedWorkoutPlan;
  }>(`/api/workouts/my-plans/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  return response.plan_record;
}

export async function setWorkoutExerciseCompletion(
  planId: string,
  exerciseId: string,
  completed: boolean,
): Promise<SavedWorkoutPlan> {
  const response = await requestAuthenticatedJson<{
    plan_record: SavedWorkoutPlan;
  }>(`/api/workouts/my-plans/${encodeURIComponent(planId)}/completion`, {
    method: "PATCH",
    body: JSON.stringify({ exercise_id: exerciseId, completed }),
  });
  return response.plan_record;
}

export async function deleteWorkoutPlan(id: string): Promise<void> {
  await requestAuthenticatedJson<{ message: string }>(
    `/api/workouts/my-plans/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}
