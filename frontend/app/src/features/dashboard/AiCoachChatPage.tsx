import { useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  LuActivity,
  LuCalendarDays,
  LuMenu,
  LuMessageCircle,
  LuPlus,
  LuSend,
  LuSparkles,
} from "react-icons/lu";
import DashboardSidebar from "./components/DashboardSidebar";
import { askAiCoach } from "../../api/ai";
import { dashboardMockData } from "../../data/dashboard.mock";
import { getAuthUser } from "../auth/session";

type ChatMessage = {
  id: number;
  role: "user" | "coach";
  text: string;
  time: string;
};

const recentConversations = [
  {
    title: "Upper body workout approach",
    detail: "Today · Current conversation",
    prompt: "How should I approach today's upper body workout?",
  },
  {
    title: "Protein ideas for busy days",
    detail: "Yesterday",
    prompt: "What should I eat to get more protein on a busy day?",
  },
  {
    title: "Improving my squat form",
    detail: "Nov 12",
    prompt: "How can I improve my squat form?",
  },
];

export default function AiCoachChatPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeConversation, setActiveConversation] = useState(-1);
  const [pageNotice, setPageNotice] = useState("");
  const [aiError, setAiError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const user = getAuthUser();
  const navigationState: unknown = location.state;
  const suggestedPrompt =
    typeof navigationState === "object" &&
    navigationState !== null &&
    "prompt" in navigationState &&
    typeof navigationState.prompt === "string"
      ? navigationState.prompt
      : "";

  useEffect(() => {
    if (!suggestedPrompt.trim()) return;
    setPrompt(suggestedPrompt.slice(0, 500));
    navigate(location.pathname, { replace: true, state: null });
    inputRef.current?.focus();
  }, [location.pathname, navigate, suggestedPrompt]);

  if (!user) {
    return <Navigate to="/" replace />;
  }

  function handleNavigation(label: string) {
    if (label === "Dashboard") {
      navigate("/dashboard");
    } else if (label === "Workout Plan") {
      navigate("/dashboard/workout-plan");
    } else if (label === "Nutrition & Macros") {
      navigate("/dashboard/nutrition");
    } else if (label === "Exercise Library") {
      navigate("/dashboard/exercise-library");
    } else if (label === "My Profile") {
      navigate("/dashboard/profile");
    } else if (label === "Settings") {
      navigate("/dashboard/settings");
    } else if (label === "Progress Analytics") {
      navigate("/dashboard/analytics");
    } else if (label !== "AI Coach Chat") {
      setPageNotice(`${label} will be available in a future update.`);
    }
  }

  async function sendMessage(
    text: string,
    conversationIndex = -1,
    previousMessages: ChatMessage[] = messages,
  ) {
    const trimmedText = text.trim();
    if (!trimmedText || isLoading) return;

    const time = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date());

    const history = previousMessages.slice(-12).map((message) => ({
      role: message.role === "coach" ? "assistant" as const : "user" as const,
      text: message.text,
    }));
    const messageId = Date.now();
    setMessages((current) => [
      ...current,
      { id: messageId, role: "user", text: trimmedText, time },
    ]);
    setPrompt(trimmedText);
    setAiError("");
    setActiveConversation(conversationIndex);
    setIsLoading(true);
    try {
      const reply = await askAiCoach({ prompt: trimmedText, history });
      setMessages((current) => [
        ...current,
        { id: messageId + 1, role: "coach", text: reply, time },
      ]);
      setPrompt("");
    } catch (error) {
      setAiError(
        error instanceof Error ? error.message : "The AI request could not be completed.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(prompt);
  }

  function startNewConversation() {
    if (isLoading) return;
    setMessages([]);
    setPrompt("");
    setActiveConversation(-1);
    setAiError("");
    inputRef.current?.focus();
  }

  function openConversation(index: number) {
    if (isLoading) return;
    const conversation = recentConversations[index];
    setMessages([]);
    setAiError("");
    void sendMessage(conversation.prompt, index, []);
  }

  const firstName = user.name.split(" ")[0];

  return (
    <div className={`dashboard-shell${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
      <DashboardSidebar
        collapsed={sidebarCollapsed}
        integrations={dashboardMockData.integrations}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectNav={handleNavigation}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        user={user}
      />

      <main className="dashboard-main coach-chat-main">
        <header className="coach-chat-page-header">
          <div className="coach-chat-title">
            <button
              aria-label="Open navigation menu"
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              type="button"
            >
              <LuMenu size={18} />
            </button>
            <div>
              <h1>AI Coach Chat</h1>
              <p>Your personal trainer, one conversation away.</p>
            </div>
          </div>
          <button
            className="coach-new-conversation"
            disabled={isLoading}
            onClick={startNewConversation}
            type="button"
          >
            <LuPlus size={16} aria-hidden="true" />
            New conversation
          </button>
        </header>

        {pageNotice && (
          <div className="dashboard-notice" role="status">
            <span>{pageNotice}</span>
            <button
              aria-label="Dismiss message"
              onClick={() => setPageNotice("")}
              type="button"
            >
              ×
            </button>
          </div>
        )}

        <div className="coach-chat-layout">
          <section aria-label="Conversation with PulseAI Coach" className="coach-chat-panel">
            <header className="coach-chat-panel-header">
              <span className="coach-avatar" aria-hidden="true">
                <LuSparkles size={18} />
              </span>
              <div className="coach-panel-identity">
                <h2>PulseAI Coach</h2>
                <p>Personalized with your workouts, nutrition &amp; recovery</p>
              </div>
              <span className="coach-availability">
                <span aria-hidden="true" />
                Available
              </span>
            </header>

            <div aria-live="polite" className="coach-messages">
              {messages.length === 0 ? (
                <div className="coach-empty-state">
                  <span className="coach-avatar" aria-hidden="true">
                    <LuSparkles size={20} />
                  </span>
                  <h2>What would you like help with, {firstName}?</h2>
                  <p>Ask about your training, meals, or recovery.</p>
                </div>
              ) : (
                <>
                  <p className="coach-date-divider">
                    TODAY · {new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(new Date()).toUpperCase()}
                  </p>
                  {messages.map((message) =>
                    message.role === "user" ? (
                      <article className="coach-user-message" key={message.id}>
                        <p>{message.text}</p>
                        <span>{firstName} · {message.time}</span>
                      </article>
                    ) : (
                      <article className="coach-response" key={message.id}>
                        <span className="coach-avatar" aria-hidden="true">
                          <LuSparkles size={16} />
                        </span>
                        <div className="coach-response-content">
                          <strong>PulseAI Coach</strong>
                          <p>{message.text}</p>
                          <span className="coach-message-time">{message.time} · Google Gemini</span>
                        </div>
                      </article>
                    ),
                  )}
                </>
              )}
            </div>

            <div className="coach-chat-actions">
              <div className="coach-suggestions" aria-label="Suggested questions">
                {["Adjust my workout", "What should I eat?", "Recovery tips"].map((suggestion) => (
                  <button
                    key={suggestion}
                    disabled={isLoading}
                    onClick={() => void sendMessage(suggestion)}
                    type="button"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
              <form className="coach-chat-input" onSubmit={handleSubmit}>
                <label className="visually-hidden" htmlFor="coach-chat-prompt">
                  Ask PulseAI Coach
                </label>
                <input
                  id="coach-chat-prompt"
                  maxLength={500}
                  onChange={(event) => setPrompt(event.target.value)}
                  disabled={isLoading}
                  placeholder="Ask about your training, meals or recovery..."
                  ref={inputRef}
                  value={prompt}
                />
                <button
                  aria-label="Send message"
                  disabled={!prompt.trim() || isLoading}
                  type="submit"
                >
                  <LuSend size={17} aria-hidden="true" />
                </button>
              </form>
              {isLoading && <p className="coach-loading" role="status">Gemini is preparing a response…</p>}
              {aiError && <p className="ai-request-error" role="alert">{aiError}</p>}
              <p className="coach-disclaimer">
                Google Gemini generates replies. Free-tier prompts may be used to improve Google products;
                avoid sensitive health details. AI guidance is not medical advice.
              </p>
            </div>
          </section>

          <aside className="coach-chat-sidebar">
            <section className="coach-context-card">
              <h2>Your coaching context</h2>
              <p className="coach-context-intro">A plan that adapts to you.</p>
              <dl>
                <div>
                  <dt>Current focus</dt>
                  <dd>Build strength &amp; stay consistent</dd>
                </div>
                <div>
                  <dt>Today’s session</dt>
                  <dd>Upper Body Strength · 45 min</dd>
                </div>
                <div>
                  <dt>Weekly workouts</dt>
                  <dd>3 / 4 sessions completed</dd>
                </div>
                <div>
                  <dt>Recovery &amp; readiness</dt>
                  <dd><strong>88% · Optimal</strong></dd>
                </div>
              </dl>
            </section>

            <section className="coach-recent-card">
              <h2>Recent conversations</h2>
              <ul>
                {recentConversations.map((conversation, index) => (
                  <li key={conversation.title}>
                    <button
                      aria-current={activeConversation === index ? "true" : undefined}
                      className={activeConversation === index ? "is-selected" : ""}
                      disabled={isLoading}
                      onClick={() => openConversation(index)}
                      type="button"
                    >
                      <LuMessageCircle size={16} aria-hidden="true" />
                      <span>
                        <strong>{conversation.title}</strong>
                        <small>{conversation.detail}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="coach-progress-card">
              <div>
                <LuActivity size={17} aria-hidden="true" />
                <h2>Small steps. Lasting progress.</h2>
              </div>
              <p>One more session will complete your weekly goal.</p>
              <p>Ask your coach to help you fit it into your schedule.</p>
              <LuCalendarDays className="coach-progress-decoration" size={18} aria-hidden="true" />
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
