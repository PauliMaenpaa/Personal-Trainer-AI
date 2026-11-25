import { LuChevronRight } from "react-icons/lu";
import type { ScheduleItem } from "../../../types/dashboard";

interface UpcomingScheduleProps {
  items: ScheduleItem[];
  onViewAll: () => void;
}

export default function UpcomingSchedule({
  items,
  onViewAll,
}: UpcomingScheduleProps) {
  return (
    <section className="dashboard-card schedule-card">
      <div className="schedule-heading">
        <h2>Upcoming Schedule</h2>
        <button className="schedule-view-all" onClick={onViewAll} type="button">
          View all
        </button>
      </div>
      <ul className="schedule-list">
        {items.map((item) => (
          <li key={item.id}>
            <div className="schedule-date">
              <span>{item.weekday}</span>
              <strong>{item.date}</strong>
            </div>
            <div className="schedule-description">
              <strong>{item.title}</strong>
              <span>
                {item.duration} <span aria-hidden="true">·</span>{" "}
                {item.description}
              </span>
            </div>
            <LuChevronRight className="schedule-chevron" size={15} aria-hidden="true" />
          </li>
        ))}
      </ul>
    </section>
  );
}
