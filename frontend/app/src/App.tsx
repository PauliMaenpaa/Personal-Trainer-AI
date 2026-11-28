import { Navigate, Route, Routes } from "react-router-dom";
import RequireAuth from "./features/auth/RequireAuth";
import DashboardPage from "./features/dashboard/DashboardPage";
import AiCoachChatPage from "./features/dashboard/AiCoachChatPage";
import WorkoutPlanPage from "./features/dashboard/WorkoutPlanPage";
import NutritionMacrosPage from "./features/dashboard/NutritionMacrosPage";
import ExerciseLibraryPage from "./features/dashboard/ExerciseLibraryPage";
import MyProfilePage from "./features/dashboard/MyProfilePage";
import SettingsPage from "./features/dashboard/SettingsPage";
import ProgressAnalyticsPage from "./features/dashboard/ProgressAnalyticsPage";
import LoginPage from "./features/auth/LoginPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/dashboard/chat" element={<AiCoachChatPage />} />
        <Route path="/dashboard/workout-plan" element={<WorkoutPlanPage />} />
        <Route path="/dashboard/nutrition" element={<NutritionMacrosPage />} />
        <Route
          path="/dashboard/exercise-library"
          element={<ExerciseLibraryPage />}
        />
        <Route path="/dashboard/profile" element={<MyProfilePage />} />
        <Route path="/dashboard/settings" element={<SettingsPage />} />
        <Route path="/dashboard/analytics" element={<ProgressAnalyticsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
