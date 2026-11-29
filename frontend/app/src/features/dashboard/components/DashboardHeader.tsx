import { LuDumbbell, LuMenu } from "react-icons/lu";
import type { AuthUser } from "../../../types/auth";

interface DashboardHeaderProps {
  user: AuthUser;
  date: string;
  onMenuClick: () => void;
  onViewPrograms: () => void;
}

export default function DashboardHeader({
  user,
  date,
  onMenuClick,
  onViewPrograms,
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
      <button className="start-workout-button" onClick={onViewPrograms} type="button">
        <LuDumbbell size={17} aria-hidden="true" />
        View Training Programs
      </button>
    </header>
  );
}
