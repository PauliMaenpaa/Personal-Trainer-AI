import type { AuthUser } from "./auth";

export type DashboardMetricIcon =
  | "workouts"
  | "steps"
  | "nutrition"
  | "recovery";

export interface DashboardMetric {
  id: string;
  label: string;
  value: string;
  detail: string;
  progressPercent: number;
  note: string;
  icon: DashboardMetricIcon;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  setsAndReps: string;
  target: string;
  completed: boolean;
}

export interface WorkoutPlan {
  title: string;
  focus: string;
  durationMinutes: number;
  exercises: WorkoutExercise[];
}

export type InsightIcon = "progress" | "hydration";

export interface CoachInsight {
  id: string;
  title: string;
  description: string;
  icon: InsightIcon;
}

export type ActivityDayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface ActivityDay {
  key: ActivityDayKey;
  label: string;
  volumeKg: number;
  barLevel: "none" | "low" | "medium" | "high";
}

export interface ScheduleItem {
  id: string;
  weekday: string;
  date: string;
  title: string;
  duration: string;
  description: string;
}

export interface DashboardData {
  user: AuthUser;
  metrics: DashboardMetric[];
  workout: WorkoutPlan;
  insights: CoachInsight[];
  activity: {
    sessions: number;
    weeklyVolumeKg: number;
    percentChange: number;
    days: ActivityDay[];
  };
  schedule: ScheduleItem[];
  integrations: {
    providers: string[];
    syncStatus: string;
  };
}
