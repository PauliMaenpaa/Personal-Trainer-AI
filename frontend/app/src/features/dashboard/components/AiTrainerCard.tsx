import { useState, type FormEvent } from "react";
import {
  LuDroplet,
  LuSend,
  LuSparkles,
  LuTrendingUp,
} from "react-icons/lu";
import { getMockCoachReply } from "../../../data/dashboard.mock";
import type { CoachInsight } from "../../../types/dashboard";

export default function AiTrainerCard({
  insights,
}: {
  insights: CoachInsight[];
}) {
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) return;

    setReply(getMockCoachReply(trimmedPrompt));
    setPrompt("");
  }

  return (
    <section className="dashboard-card ai-trainer-card">
      <div className="ai-trainer-heading">
        <LuSparkles size={20} aria-hidden="true" />
        <h2>AI Trainer Insights</h2>
      </div>
      <p className="ai-trainer-subtitle">A smarter plan, shaped by your progress.</p>

      <div className="insight-list">
        {insights.map((insight) => {
          const Icon = insight.icon === "progress" ? LuTrendingUp : LuDroplet;
          return (
            <article className="insight-item" key={insight.id}>
              <span className="insight-icon" aria-hidden="true">
                <Icon size={16} />
              </span>
              <div>
                <h3>{insight.title}</h3>
                <p>{insight.description}</p>
              </div>
            </article>
          );
        })}
      </div>

      {reply && (
        <p className="coach-reply" aria-live="polite">
          {reply}
        </p>
      )}

      <form className="coach-prompt" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="coach-prompt">
          Ask your AI trainer
        </label>
        <input
          id="coach-prompt"
          maxLength={160}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ask your AI trainer..."
          value={prompt}
        />
        <button
          aria-label="Send question to AI trainer"
          disabled={!prompt.trim()}
          type="submit"
        >
          <LuSend size={14} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
