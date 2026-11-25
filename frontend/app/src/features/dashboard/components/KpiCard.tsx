import {
  LuDumbbell,
  LuFlame,
  LuFootprints,
  LuHeartPulse,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import type { DashboardMetric } from "../../../types/dashboard";

const metricIcons: Record<DashboardMetric["icon"], IconType> = {
  workouts: LuDumbbell,
  steps: LuFootprints,
  nutrition: LuFlame,
  recovery: LuHeartPulse,
};

export default function KpiCard({ metric }: { metric: DashboardMetric }) {
  const Icon = metricIcons[metric.icon];

  return (
    <article className="kpi-card">
      <div className="kpi-heading">
        <h2>{metric.label}</h2>
        <Icon size={18} aria-hidden="true" />
      </div>
      <p className="kpi-value">
        <strong>{metric.value}</strong>
        <span>{metric.detail}</span>
      </p>
      <progress
        aria-label={`${metric.label} progress`}
        className="kpi-progress"
        max={100}
        value={metric.progressPercent}
      />
      <p className="kpi-note">{metric.note}</p>
    </article>
  );
}
