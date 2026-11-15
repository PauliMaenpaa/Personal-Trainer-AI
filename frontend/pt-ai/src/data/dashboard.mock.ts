import type { DashboardData } from "../types/dashboard";

export const dashboardMockData: DashboardData = {
  user: {
    id: "demo-user",
    name: "Alex Morgan",
    email: "alex@example.com",
    plan: "Pro Plan",
  },
  metrics: [
    {
      id: "weekly-workouts",
      label: "Weekly workouts",
      value: "3",
      detail: "/ 4 sessions",
      progressPercent: 75,
      note: "One more to hit your goal",
      icon: "workouts",
    },
    {
      id: "daily-steps",
      label: "Daily steps",
      value: "8,420",
      detail: "/ 10,000",
      progressPercent: 84,
      note: "1,580 steps to your daily goal",
      icon: "steps",
    },
    {
      id: "calories-macros",
      label: "Calories & macros",
      value: "1,850",
      detail: "/ 2,200 kcal",
      progressPercent: 84,
      note: "P 140g   ·   C 210g   ·   F 50g",
      icon: "nutrition",
    },
    {
      id: "recovery-readiness",
      label: "Recovery & readiness",
      value: "88%",
      detail: "Optimal",
      progressPercent: 88,
      note: "Well rested. Ready to train.",
      icon: "recovery",
    },
  ],
  workout: {
    title: "Today's AI-Generated Workout",
    focus: "Upper Body Strength",
    durationMinutes: 45,
    exercises: [
      {
        id: "bench-press",
        name: "Barbell bench press",
        setsAndReps: "4 × 8–10",
        target: "60 kg",
        completed: true,
      },
      {
        id: "lat-pulldown",
        name: "Lat pulldown",
        setsAndReps: "3 × 10–12",
        target: "45 kg",
        completed: false,
      },
      {
        id: "dumbbell-press",
        name: "Seated dumbbell press",
        setsAndReps: "3 × 10",
        target: "18 kg / side",
        completed: false,
      },
      {
        id: "cable-row",
        name: "Cable row",
        setsAndReps: "3 × 12",
        target: "40 kg",
        completed: false,
      },
      {
        id: "bicep-curl",
        name: "Dumbbell bicep curl",
        setsAndReps: "3 × 12",
        target: "12 kg / side",
        completed: false,
      },
    ],
  },
  insights: [
    {
      id: "progression",
      title: "You're ready to level up",
      description:
        "Bench press felt strong last week. Try +2.5 kg on your final set today.",
      icon: "progress",
    },
    {
      id: "hydration",
      title: "Hydrate for better recovery",
      description:
        "Aim for 2.5 L today. Add a glass of water before your next session.",
      icon: "hydration",
    },
  ],
  activity: {
    sessions: 3,
    weeklyVolumeKg: 6240,
    percentChange: 12,
    days: [
      { key: "mon", label: "Mon", volumeKg: 1600, barLevel: "medium" },
      { key: "tue", label: "Tue", volumeKg: 0, barLevel: "none" },
      { key: "wed", label: "Wed", volumeKg: 2200, barLevel: "high" },
      { key: "thu", label: "Thu", volumeKg: 0, barLevel: "none" },
      { key: "fri", label: "Fri", volumeKg: 2600, barLevel: "high" },
      { key: "sat", label: "Sat", volumeKg: 0, barLevel: "none" },
      { key: "sun", label: "Sun", volumeKg: 0, barLevel: "none" },
    ],
  },
  schedule: [
    {
      id: "recovery-17",
      weekday: "TUE",
      date: "17",
      title: "Active recovery",
      duration: "20 min",
      description: "Mobility & stretching",
    },
    {
      id: "lower-body-18",
      weekday: "WED",
      date: "18",
      title: "Lower body strength",
      duration: "50 min",
      description: "Progressive overload",
    },
    {
      id: "conditioning-20",
      weekday: "FRI",
      date: "20",
      title: "Full body conditioning",
      duration: "35 min",
      description: "Strength & cardio",
    },
  ],
  integrations: {
    providers: ["Apple Health", "Garmin"],
    syncStatus: "Synced 2 min ago",
  },
};

export function getMockCoachReply(prompt: string): string {
  const normalizedPrompt = prompt.toLowerCase();

  if (normalizedPrompt.includes("recover") || normalizedPrompt.includes("rest")) {
    return "Your readiness is strong today. Keep your warm-up controlled and take a rest day if soreness changes your form.";
  }
  if (normalizedPrompt.includes("food") || normalizedPrompt.includes("eat")) {
    return "You have about 350 kcal left in today's target. A protein-rich snack can help you finish close to your macro goals.";
  }
  if (normalizedPrompt.includes("workout") || normalizedPrompt.includes("exercise")) {
    return "Your upper-body session is ready. Start with the bench press, and check off each exercise as you complete it.";
  }

  return "Good question. Based on today's plan, focus on steady effort, good technique, and enough water around your workout.";
}
