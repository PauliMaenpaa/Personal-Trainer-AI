import { useState, type FormEvent } from "react";
import {
  LuSend,
  LuSparkles,
} from "react-icons/lu";
import { askAiCoach } from "../../../api/ai";

export default function AiTrainerCard() {
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isLoading) return;

    setError("");
    setReply("");
    setIsLoading(true);
    try {
      setReply(await askAiCoach({ prompt: trimmedPrompt }));
      setPrompt("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The AI request could not be completed.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="dashboard-card ai-trainer-card">
      <div className="ai-trainer-heading">
        <LuSparkles size={20} aria-hidden="true" />
        <h2>AI Trainer Insights</h2>
      </div>
      <p className="ai-trainer-subtitle">
        Ask a training or nutrition question. Your saved activity is not automatically included.
      </p>

      {(reply || isLoading) && (
        <p className="coach-reply" aria-live="polite">
          {isLoading ? "Gemini is preparing a response…" : reply}
        </p>
      )}
      {error && <p className="ai-request-error" role="alert">{error}</p>}

      <form className="coach-prompt" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="coach-prompt">
          Ask your AI trainer
        </label>
        <input
          id="coach-prompt"
          maxLength={160}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ask your AI trainer..."
          disabled={isLoading}
          value={prompt}
        />
        <button
          aria-label="Send question to AI trainer"
          disabled={!prompt.trim() || isLoading}
          type="submit"
        >
          <LuSend size={14} aria-hidden="true" />
        </button>
      </form>
      <p className="ai-privacy-note">
        Google Gemini’s free tier may use prompts to improve its products. Don’t include sensitive health details.
      </p>
    </section>
  );
}
