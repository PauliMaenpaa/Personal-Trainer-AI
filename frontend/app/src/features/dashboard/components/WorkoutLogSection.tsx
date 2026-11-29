import { useEffect, useState, type FormEvent } from "react";
import {
  createWorkoutLog,
  deleteWorkoutLog,
  getWorkoutLogs,
  updateWorkoutLog,
  type WorkoutLog,
} from "../../../api/tracking";

type WorkoutDraft = {
  exercise: string;
  weight: string;
  reps: string;
  sets: string;
  rpe: string;
  notes: string;
};

export interface WorkoutLogPrefill {
  exercise: string;
  sets: number;
  plannedReps: string;
  rpe: number;
}

const emptyDraft: WorkoutDraft = {
  exercise: "",
  weight: "",
  reps: "",
  sets: "",
  rpe: "",
  notes: "",
};

function toDraft(workout: WorkoutLog): WorkoutDraft {
  return {
    exercise: workout.exercise,
    weight: String(workout.weight),
    reps: String(workout.reps),
    sets: workout.sets === null ? "" : String(workout.sets),
    rpe: workout.rpe === null ? "" : String(workout.rpe),
    notes: workout.notes,
  };
}

export default function WorkoutLogSection({
  prefill,
}: {
  prefill: WorkoutLogPrefill | null;
}) {
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    getWorkoutLogs()
      .then((entries) => {
        if (active) setWorkouts(entries);
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Workout logs could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!prefill) return;
    setDraft({
      exercise: prefill.exercise,
      weight: "",
      reps: "",
      sets: String(prefill.sets),
      rpe: String(prefill.rpe),
      notes: "",
    });
    setEditingId(null);
    setErrorMessage("");
    setNotice(
      `Added from your plan (${prefill.plannedReps} reps planned). Enter the weight and actual reps before saving.`,
    );
  }, [prefill]);

  async function saveWorkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage("");
    const input = {
      exercise: draft.exercise.trim(),
      weight: Number(draft.weight),
      reps: Number(draft.reps),
      sets: draft.sets ? Number(draft.sets) : null,
      rpe: draft.rpe ? Number(draft.rpe) : null,
      notes: draft.notes.trim(),
    };

    try {
      if (editingId) {
        const updated = await updateWorkoutLog(editingId, input);
        setWorkouts((current) =>
          current.map((entry) => (entry.id === updated.id ? updated : entry)),
        );
        setNotice("Workout updated.");
      } else {
        const created = await createWorkoutLog(input);
        setWorkouts((current) => [created, ...current]);
        setNotice("Workout saved.");
      }
      setDraft(emptyDraft);
      setEditingId(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The workout could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function removeWorkout(workout: WorkoutLog) {
    setErrorMessage("");
    try {
      await deleteWorkoutLog(workout.id);
      setWorkouts((current) => current.filter((entry) => entry.id !== workout.id));
      setNotice("Workout deleted.");
      if (editingId === workout.id) {
        setEditingId(null);
        setDraft(emptyDraft);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The workout could not be deleted.",
      );
    }
  }

  function editWorkout(workout: WorkoutLog) {
    setDraft(toDraft(workout));
    setEditingId(workout.id);
    setNotice("");
  }

  return (
    <section aria-labelledby="workout-log-title" className="workout-log-card" id="workout-log">
      <header>
        <div>
          <h2 id="workout-log-title">Workout log</h2>
          <p>Saved to your account and available after you sign in again.</p>
        </div>
      </header>

      {errorMessage && <p className="workout-log-message is-error" role="alert">{errorMessage}</p>}
      {notice && <p className="workout-log-message" role="status">{notice}</p>}

      <form className="workout-log-form" onSubmit={saveWorkout}>
        <label>
          Exercise
          <input
            onChange={(event) => setDraft({ ...draft, exercise: event.target.value })}
            required
            value={draft.exercise}
          />
        </label>
        <label>
          Weight (kg)
          <input
            min={0}
            onChange={(event) => setDraft({ ...draft, weight: event.target.value })}
            required
            step="any"
            type="number"
            value={draft.weight}
          />
        </label>
        <label>
          Reps
          <input
            min={1}
            onChange={(event) => setDraft({ ...draft, reps: event.target.value })}
            required
            type="number"
            value={draft.reps}
          />
        </label>
        <label>
          Sets
          <input
            min={1}
            onChange={(event) => setDraft({ ...draft, sets: event.target.value })}
            type="number"
            value={draft.sets}
          />
        </label>
        <label>
          RPE
          <input
            max={10}
            min={1}
            onChange={(event) => setDraft({ ...draft, rpe: event.target.value })}
            step="any"
            type="number"
            value={draft.rpe}
          />
        </label>
        <label className="workout-log-notes">
          Notes
          <input
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            value={draft.notes}
          />
        </label>
        <div className="workout-log-form-actions">
          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setDraft(emptyDraft);
              }}
              type="button"
            >
              Cancel edit
            </button>
          )}
          <button disabled={isSaving} type="submit">
            {isSaving ? "Saving…" : editingId ? "Save changes" : "Log workout"}
          </button>
        </div>
      </form>

      <div className="workout-log-list">
        {isLoading ? (
          <p role="status">Loading saved workouts…</p>
        ) : workouts.length === 0 ? (
          <p>No workouts saved yet.</p>
        ) : (
          workouts.map((workout) => (
            <article key={workout.id}>
              <div>
                <strong>{workout.exercise}</strong>
                <span>
                  {workout.weight} kg · {workout.sets ?? "—"} sets × {workout.reps} reps
                  {workout.rpe === null ? "" : ` · RPE ${workout.rpe}`}
                </span>
                {workout.notes && <small>{workout.notes}</small>}
              </div>
              <time>{new Intl.DateTimeFormat("en-US", {
                dateStyle: "short",
                timeStyle: "short",
              }).format(new Date(workout.created_at))}</time>
              <div className="workout-log-item-actions">
                <button onClick={() => editWorkout(workout)} type="button">Edit</button>
                <button onClick={() => void removeWorkout(workout)} type="button">Delete</button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
