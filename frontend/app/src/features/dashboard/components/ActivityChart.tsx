import { LuTrendingUp } from "react-icons/lu";
import type { DashboardData } from "../../../types/dashboard";

interface ActivityChartProps {
  activity: DashboardData["activity"];
  dateRange: string;
}

export default function ActivityChart({
  activity,
  dateRange,
}: ActivityChartProps) {
  return (
    <section className="dashboard-card activity-card">
      <div className="activity-header">
        <div>
          <h2>Weekly Activity &amp; Volume</h2>
          <p>
            {activity.sessions} sessions <span aria-hidden="true">·</span>{" "}
            {activity.weeklyVolumeKg.toLocaleString()} kg lifted this week
          </p>
        </div>
        <span className="date-range-label">
          {dateRange}
        </span>
      </div>

      <div
        className="activity-chart"
        role="img"
        aria-label={`Weekly training volume. ${activity.sessions} sessions, ${activity.weeklyVolumeKg.toLocaleString()} kilograms lifted.`}
      >
        <div className="chart-scale" aria-hidden="true">
          <span>3k</span>
          <span>2k</span>
          <span>1k</span>
          <span>0</span>
        </div>
        <div className="activity-days">
          {activity.days.map((day) => (
            <div className="activity-day" data-day={day.key} key={day.key}>
              <div
                className={`activity-bar activity-bar--${day.barLevel}`}
                title={`${day.volumeKg.toLocaleString()} kg`}
              />
              <span>{day.label}</span>
            </div>
          ))}
        </div>
      </div>

      <p className="volume-comparison">
        <LuTrendingUp size={14} aria-hidden="true" />
        <strong>{activity.percentChange}% more volume</strong>
        <span>than last week</span>
      </p>
    </section>
  );
}
