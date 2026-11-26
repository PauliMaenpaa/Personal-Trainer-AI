import { requestJson } from "./client";
import { getAuthToken } from "../features/auth/session";

export interface CoachHistoryMessage {
  role: "user" | "assistant";
  text: string;
}

export interface GeneratedPlanExercise {
  name: string;
  sets: number;
  reps: string;
  rpe: number;
}

export interface GeneratedPlanDay {
  day: string;
  focus: string;
  exercises: GeneratedPlanExercise[];
}

export interface GeneratedWorkoutPlan {
  title: string;
  goal: string;
  fitness_level: string;
  days_per_week: number;
  limitations: string;
  schedule: GeneratedPlanDay[];
  instructions: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function postAiRequest(path: string, body: object): Promise<unknown> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Your session has expired. Sign in again to use AI features.");
  }

  return requestJson<unknown>(path, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export async function askAiCoach(input: {
  prompt: string;
  history?: CoachHistoryMessage[];
  context?: string;
}): Promise<string> {
  const response = await postAiRequest("/api/ai/chat", input);
  if (!isRecord(response) || typeof response.reply !== "string" || !response.reply.trim()) {
    throw new Error("The AI service returned an invalid response.");
  }
  return response.reply.trim();
}

function isGeneratedPlanExercise(value: unknown): value is GeneratedPlanExercise {
  return (
    isRecord(value) &&
    typeof value.name === "string" &&
    typeof value.sets === "number" &&
    Number.isInteger(value.sets) &&
    typeof value.reps === "string" &&
    typeof value.rpe === "number" &&
    Number.isInteger(value.rpe)
  );
}

function isGeneratedWorkoutPlan(value: unknown): value is GeneratedWorkoutPlan {
  return (
    isRecord(value) &&
    typeof value.title === "string" &&
    typeof value.goal === "string" &&
    typeof value.fitness_level === "string" &&
    typeof value.days_per_week === "number" &&
    typeof value.limitations === "string" &&
    typeof value.instructions === "string" &&
    Array.isArray(value.schedule) &&
    value.schedule.every(
      (day) =>
        isRecord(day) &&
        typeof day.day === "string" &&
        typeof day.focus === "string" &&
        Array.isArray(day.exercises) &&
        day.exercises.every(isGeneratedPlanExercise),
    )
  );
}

export async function generateAiWorkoutPlan(input: {
  goal: string;
  fitness_level: string;
  days_per_week: number;
  limitations?: string;
}): Promise<GeneratedWorkoutPlan> {
  const response = await postAiRequest("/api/ai/workout-plan", input);
  if (!isRecord(response) || !isGeneratedWorkoutPlan(response.plan)) {
    throw new Error("The AI service returned an invalid workout plan.");
  }
  return response.plan;
}
