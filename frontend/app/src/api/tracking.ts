import { requestAuthenticatedJson } from "./authenticated";

export interface WorkoutLog {
  id: string;
  exercise: string;
  weight: number;
  reps: number;
  sets: number | null;
  rpe: number | null;
  notes: string;
  created_at: string;
}

export interface WorkoutLogInput {
  exercise: string;
  weight: number;
  reps: number;
  sets: number | null;
  rpe: number | null;
  notes: string;
}

export interface NutritionLog {
  id: string;
  meal_name: string;
  description: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  created_at: string;
}

export type NutritionLogInput = Omit<NutritionLog, "id" | "created_at">;

export async function getWorkoutLogs(): Promise<WorkoutLog[]> {
  const response = await requestAuthenticatedJson<{ workouts: WorkoutLog[] }>(
    "/api/tracking/workouts",
  );
  return response.workouts;
}

export async function createWorkoutLog(input: WorkoutLogInput): Promise<WorkoutLog> {
  const response = await requestAuthenticatedJson<{ workout: WorkoutLog }>(
    "/api/tracking/workouts",
    { method: "POST", body: JSON.stringify(input) },
  );
  return response.workout;
}

export async function updateWorkoutLog(
  id: string,
  input: Partial<WorkoutLogInput>,
): Promise<WorkoutLog> {
  const response = await requestAuthenticatedJson<{ workout: WorkoutLog }>(
    `/api/tracking/workouts/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return response.workout;
}

export async function deleteWorkoutLog(id: string): Promise<void> {
  await requestAuthenticatedJson<{ message: string }>(
    `/api/tracking/workouts/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}

export async function getNutritionLogs(): Promise<NutritionLog[]> {
  const response = await requestAuthenticatedJson<{ nutrition: NutritionLog[] }>(
    "/api/tracking/nutrition",
  );
  return response.nutrition;
}

export async function createNutritionLog(
  input: NutritionLogInput,
): Promise<NutritionLog> {
  const response = await requestAuthenticatedJson<{ nutrition: NutritionLog }>(
    "/api/tracking/nutrition",
    { method: "POST", body: JSON.stringify(input) },
  );
  return response.nutrition;
}

export async function updateNutritionLog(
  id: string,
  input: Partial<NutritionLogInput>,
): Promise<NutritionLog> {
  const response = await requestAuthenticatedJson<{ nutrition: NutritionLog }>(
    `/api/tracking/nutrition/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return response.nutrition;
}

export async function deleteNutritionLog(id: string): Promise<void> {
  await requestAuthenticatedJson<{ message: string }>(
    `/api/tracking/nutrition/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}
