import { requestAuthenticatedJson } from "./authenticated";

export interface ExerciseLibraryEntry {
  id: string;
  name: string;
  sets: number;
  reps: string;
  rpe: number;
  focus_areas: string[];
  fitness_level: string;
  source: "ai_generated" | "custom";
  updated_at: string;
}

export interface NewExerciseLibraryEntry {
  name: string;
  sets: number;
  reps: string;
  rpe: number;
  focus_areas: string[];
}

export async function getExerciseLibrary(): Promise<ExerciseLibraryEntry[]> {
  const response = await requestAuthenticatedJson<{
    exercises: ExerciseLibraryEntry[];
  }>("/api/exercises/library");
  return response.exercises;
}

export async function createExerciseLibraryEntry(
  input: NewExerciseLibraryEntry,
): Promise<ExerciseLibraryEntry> {
  const response = await requestAuthenticatedJson<{
    exercise: ExerciseLibraryEntry;
  }>("/api/exercises/library", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.exercise;
}

export async function deleteExerciseLibraryEntries(ids: string[]): Promise<number> {
  const response = await requestAuthenticatedJson<{ deleted_count: number }>(
    "/api/exercises/library",
    {
      method: "DELETE",
      body: JSON.stringify({ ids }),
    },
  );
  return response.deleted_count;
}
