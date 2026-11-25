import { LuMenu, LuPlus } from "react-icons/lu";
import type { AuthUser } from "../../../types/auth";

interface DashboardHeaderProps {
  user: AuthUser;
  date: string;
  onMenuClick: () => void;
  onStartWorkout: () => void;
}

export default function DashboardHeader({
  user,
  date,
  onMenuClick,
  onStartWorkout,
}: DashboardHeaderProps) {
  return (
    <header className="dashboard-page-header">
      <button
        aria-label="Open navigation menu"
        className="mobile-menu-button"
        onClick={onMenuClick}
        type="button"
      >
        <LuMenu size={21} />
      </button>
      <div className="dashboard-greeting">
        <h1>Welcome back, {user.name.split(" ")[0]}</h1>
        <p>{date} <span aria-hidden="true">·</span> Let’s make progress today.</p>
      </div>
      <button className="start-workout-button" onClick={onStartWorkout} type="button">
        <LuPlus size={17} aria-hidden="true" />
        Start Today’s Workout
      </button>
    </header>
  );
}
