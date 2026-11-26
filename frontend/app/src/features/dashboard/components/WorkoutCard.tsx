import { useMemo } from "react";
import { LuCheck, LuClock3, LuSparkles } from "react-icons/lu";
import type { WorkoutExercise, WorkoutPlan } from "../../../types/dashboard";

interface WorkoutCardProps {
  workout: WorkoutPlan;
  exercises: WorkoutExercise[];
  notice: string;
  isModifying: boolean;
  onModify: () => void;
  onToggleExercise: (exerciseId: string) => void;
}

export default function WorkoutCard({
  workout,
  exercises,
  notice,
  isModifying,
  onModify,
  onToggleExercise,
}: WorkoutCardProps) {
  const completedCount = useMemo(
    () => exercises.filter((exercise) => exercise.completed).length,
    [exercises],
  );

  return (
    <section className="dashboard-card workout-card" id="today-workout">
      <div className="workout-card-header">
        <div>
          <h2>{workout.title}</h2>
          <p className="workout-focus">
            {workout.focus}
            <span aria-hidden="true">·</span>
            <LuClock3 size={13} aria-hidden="true" />
            {workout.durationMinutes} min
          </p>
        </div>
        <span className="personalized-badge">
          <LuSparkles size={13} aria-hidden="true" />
          Personalized
        </span>
      </div>

      <div className="exercise-table" role="table" aria-label="Today's workout exercises">
        <div className="exercise-row exercise-table-heading" role="row">
          <span role="columnheader">Exercise</span>
          <span role="columnheader">Sets × reps</span>
          <span role="columnheader">Target</span>
          <span aria-hidden="true" />
        </div>
        {exercises.map((exercise) => (
          <div
            className={`exercise-row${exercise.completed ? " is-complete" : ""}`}
            key={exercise.id}
            role="row"
          >
            <span className="exercise-name" role="cell">
              {exercise.name}
            </span>
            <span role="cell">{exercise.setsAndReps}</span>
            <span role="cell">{exercise.target}</span>
            <span className="exercise-check-cell" role="cell">
              <button
                aria-checked={exercise.completed}
                aria-label={`${exercise.completed ? "Mark incomplete" : "Mark complete"}: ${exercise.name}`}
                className={`exercise-check${exercise.completed ? " is-checked" : ""}`}
                onClick={() => onToggleExercise(exercise.id)}
                role="checkbox"
                type="button"
              >
                {exercise.completed && <LuCheck size={14} aria-hidden="true" />}
              </button>
            </span>
          </div>
        ))}
      </div>

      <div className="workout-card-footer">
        <p aria-live="polite">
          {completedCount} of {exercises.length} exercises completed
          {notice && <span className="workout-notice"> · {notice}</span>}
        </p>
        <button
          className="modify-workout-button"
          disabled={isModifying}
          onClick={onModify}
          type="button"
        >
          <LuSparkles size={14} aria-hidden="true" />
          {isModifying ? "Asking Gemini…" : "Modify with AI"}
        </button>
      </div>
    </section>
  );
}
