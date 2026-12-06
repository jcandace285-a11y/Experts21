import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import teamData from "./generated/team.json";
import { callApi, PasswordRequired, setPassword } from "./api.js";

const TEAM = "team";
const ORCHESTRATOR = teamData.agents.find((a) => a.isOrchestrator);
const EXPERTS = teamData.agents.filter((a) => !a.isOrchestrator).sort((a, b) => a.persona.localeCompare(b.persona));
const BY_NAME = Object.fromEntries(teamData.agents.map((a) => [a.name, a]));
const STORAGE_KEY = "experts21.conversations.v1";

const MODEL_INFO = {
  opus: "Opus: deep judgment (strategy, legal, finance)",
  sonnet: "Sonnet: specialist work",
  haiku: "Haiku: fast, simple lookups",
};

const TEAM_EXAMPLES = [
  "Should we open in Doral or Kendall first? Weigh rent, demand, competition and risk.",
  "We have $250K. Is that enough to open, and how should we fund the gap?",
  "Plan our launch around the 2027 season: hiring, inventory, marketing and the opening event.",
];

function loadConversations() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

// Only finished user/assistant pairs go back to the API, so roles always alternate.
function historyOf(messages) {
  const out = [];
  for (let i = 0; i + 1 < messages.length; i += 2) {
    const [u, a] = [messages[i], messages[i + 1]];
    if (u.role === "user" && a.role === "assistant" && a.content && !a.error && !a.streaming) {
      out.push({ role: "user", content: u.content }, { role: "assistant", content: a.content });
    }
  }
  return out;
}

function expertPrompt(question, framing, brief) {
  return `Marco, the orchestrator, has brought you into a team consultation. Other experts are answering in parallel and Marco will combine the answers.

Consultant's question: ${question}

Framing: ${framing}

Your brief: ${brief}

Answer your brief in your standard answer format, concisely (about 300-500 words). Cite the research files you rely on and label estimates (est.).`;
}

function ModelBadge({ model }) {
  return (
    <span className={`badge model-${model}`} title={MODEL_INFO[model]}>
      {model}
    </span>
  );
}

function Markdown({ text }) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
    </div>
  );
}

function Sidebar({ selected, onSelect, open, busy }) {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const shown = EXPERTS.filter((a) =>
    !q || [a.persona, a.role, a.name, a.useFor, a.voice].join(" ").toLowerCase().includes(q),
  );
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="brand">
        <span className="logo" aria-hidden="true">⚽</span>
        <div>
          <strong>Experts21</strong>
          <small>Miami soccer shop advisors</small>
        </div>
      </div>
      <button className={`agent team ${selected === TEAM ? "active" : ""}`} onClick={() => onSelect(TEAM)}>
        <span className="avatar">👥</span>
        <span className="agent-text">
          <span className="agent-name">
            Ask the whole team {busy.has(TEAM) && <span className="dot" title="Working" />}
          </span>
          <span className="agent-role">
            {ORCHESTRATOR.persona} picks the experts, runs them in parallel and combines their answers
          </span>
        </span>
        <ModelBadge model={ORCHESTRATOR.model} />
      </button>
      <input
        className="filter"
        type="search"
        placeholder={`Search ${EXPERTS.length} experts`}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        aria-label="Search experts"
      />
      <nav className="agent-list" aria-label="Experts">
        {shown.map((a) => (
          <button key={a.name} className={`agent ${selected === a.name ? "active" : ""}`} onClick={() => onSelect(a.name)}>
            <span className="avatar">{a.persona[0]}</span>
            <span className="agent-text">
              <span className="agent-name">
                {a.persona} {busy.has(a.name) && <span className="dot" title="Working" />}
              </span>
              <span className="agent-role">{a.role}</span>
              <span className="agent-voice">{a.voice}</span>
            </span>
            <ModelBadge model={a.model} />
          </button>
        ))}
        {shown.length === 0 && <p className="empty-filter">No expert matches “{filter}”.</p>}
      </nav>
    </aside>
  );
}

function ChatHeader({ selected, onClear, onMenu, canClear }) {
  const a = selected === TEAM ? ORCHESTRATOR : BY_NAME[selected];
  const team = selected === TEAM;
  return (
    <header className="chat-header">
      <button className="menu" onClick={onMenu} aria-label="Show experts">☰</button>
      <div className="who">
        <h1>
          {team ? "The whole team" : a.persona} <ModelBadge model={a.model} />
        </h1>
        <p className="role">
          {team
            ? `${a.persona} (${a.role}) routes your question to the right experts, runs them in parallel and combines their answers.`
            : a.role}
        </p>
        <details className="profile">
          <summary>Personality, skills and knowledge</summary>
          <dl>
            <dt>Voice</dt>
            <dd>{a.voice}</dd>
            <dt>Working style</dt>
            <dd>{a.style}</dd>
            <dt>Model</dt>
            <dd>{MODEL_INFO[a.model]}</dd>
            {!team && (
              <>
                <dt>Ask about</dt>
                <dd>{a.useFor}</dd>
              </>
            )}
            <dt>Skills</dt>
            <dd>{a.skills.join(", ")}</dd>
            <dt>Knowledge folder</dt>
            <dd>
              {a.knowledge.length ? a.knowledge.join(", ") : "empty"}
              {a.knowledge.length === 1 && a.knowledge[0].endsWith("README.md") && " (no documents added yet)"}
            </dd>
          </dl>
        </details>
      </div>
      <button className="clear" onClick={onClear} disabled={!canClear}>
        New conversation
      </button>
    </header>
  );
}

function TeamProgress({ team }) {
  if (!team) return null;
  return (
    <div className="team-progress">
      {team.stage === "planning" && <p className="status">Marco is choosing the experts…</p>}
      {team.framing && (
        <p className="framing">
          <strong>Framing:</strong> {team.framing}
        </p>
      )}
      {team.experts?.length > 0 && (
        <div className="experts">
          {team.experts.map((e) => {
            const a = BY_NAME[e.agent];
            return (
              <details key={e.agent} className={`expert ${e.status}`}>
                <summary>
                  <span className="avatar small">{a.persona[0]}</span>
                  <span>
                    <strong>{a.persona}</strong> · {a.role}
                  </span>
                  <span className="expert-status">
                    {e.status === "running" ? "answering…" : e.status === "error" ? "failed" : "done"}
                  </span>
                </summary>
                <p className="brief">
                  <strong>Brief:</strong> {e.brief}
                </p>
                {e.text && <Markdown text={e.text} />}
                {e.error && <p className="error">{e.error}</p>}
              </details>
            );
          })}
        </div>
      )}
      {team.stage === "synthesizing" && <p className="status">Marco is combining the answers…</p>}
    </div>
  );
}

function Message({ m }) {
  if (m.role === "user") {
    return (
      <div className="msg user">
        <div className="bubble">{m.content}</div>
      </div>
    );
  }
  const a = BY_NAME[m.agent];
  return (
    <div className="msg assistant">
      <div className="msg-author">
        <span className="avatar small">{m.team ? "👥" : a?.persona[0]}</span>
        {m.team ? "Team answer (Marco)" : a?.persona}
      </div>
      <TeamProgress team={m.team} />
      {m.content && <Markdown text={m.content} />}
      {m.streaming && !m.content && !m.team && <p className="status">Thinking…</p>}
      {m.cut && <p className="status">The answer reached its length limit and stops here.</p>}
      {m.error && <p className="error">{m.error}</p>}
    </div>
  );
}

export default function App() {
  const [selected, setSelected] = useState(TEAM);
  const [conversations, setConversations] = useState(loadConversations);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(() => new Set());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [needPassword, setNeedPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const endRef = useRef(null);

  const messages = conversations[selected] || [];
  const draft = drafts[selected] || "";
  const isBusy = busy.has(selected);

  useEffect(() => {
    // Don't persist half-streamed messages.
    const done = Object.fromEntries(
      Object.entries(conversations).map(([k, list]) => [k, list.filter((m) => !m.streaming)]),
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
  }, [conversations]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, selected]);

  const examples = useMemo(() => {
    if (selected === TEAM) return TEAM_EXAMPLES;
    const a = BY_NAME[selected];
    return [`What should I know about ${a.useFor.split(",")[0]} for our Miami shop?`, "What are the three biggest risks in your area, and what would you do about each?"];
  }, [selected]);

  // Update the last message of one conversation (the one being streamed).
  const patchLast = (target, fn) =>
    setConversations((c) => {
      const list = [...(c[target] || [])];
      list[list.length - 1] = fn(list[list.length - 1]);
      return { ...c, [target]: list };
    });

  const setBusyFor = (target, on) =>
    setBusy((b) => {
      const next = new Set(b);
      if (on) next.add(target);
      else next.delete(target);
      return next;
    });

  const handleError = (target, err) => {
    if (err instanceof PasswordRequired) {
      setNeedPassword(true);
      patchLast(target, (m) => ({ ...m, streaming: false, error: "This app is password-protected. Enter the password below, then ask again." }));
    } else {
      patchLast(target, (m) => ({ ...m, streaming: false, error: err.message }));
    }
  };

  async function askAgent(target, question, history) {
    try {
      const result = await callApi(
        { mode: "chat", agent: target, messages: [...history, { role: "user", content: question }] },
        { onEvent: (_e, r) => patchLast(target, (m) => ({ ...m, content: r.text })) },
      );
      patchLast(target, (m) => ({ ...m, content: result.text, streaming: false, cut: result.done.stop_reason === "max_tokens" }));
    } catch (err) {
      handleError(target, err);
    }
  }

  async function askTeam(question, history) {
    const target = TEAM;
    const setTeam = (fn) => patchLast(target, (m) => ({ ...m, team: fn(m.team) }));
    const messagesForApi = [...history, { role: "user", content: question }];
    try {
      const { plan } = await callApi({ mode: "plan", messages: messagesForApi });
      setTeam(() => ({
        stage: "experts",
        framing: plan.framing,
        experts: plan.experts.map((e) => ({ ...e, status: "running", text: "" })),
      }));
      const setExpert = (agent, fn) =>
        setTeam((t) => ({ ...t, experts: t.experts.map((e) => (e.agent === agent ? fn(e) : e)) }));

      const results = await Promise.allSettled(
        plan.experts.map((e) =>
          callApi(
            { mode: "chat", agent: e.agent, concise: true, messages: [{ role: "user", content: expertPrompt(question, plan.framing, e.brief) }] },
            { onEvent: (_ev, r) => setExpert(e.agent, (x) => ({ ...x, text: r.text })) },
          ).then(
            (r) => (setExpert(e.agent, (x) => ({ ...x, text: r.text, status: "done" })), r.text),
            (err) => {
              setExpert(e.agent, (x) => ({ ...x, status: "error", error: err.message }));
              throw err;
            },
          ),
        ),
      );
      if (results.some((r) => r.status === "rejected" && r.reason instanceof PasswordRequired)) throw new PasswordRequired();
      const answers = plan.experts
        .map((e, i) => ({ agent: e.agent, text: results[i].status === "fulfilled" ? results[i].value : `(No answer: ${results[i].reason.message})` }));
      if (results.every((r) => r.status === "rejected")) throw new Error("None of the experts could answer. Try again.");

      setTeam((t) => ({ ...t, stage: "synthesizing" }));
      const final = await callApi(
        { mode: "synthesize", messages: messagesForApi, framing: plan.framing, answers },
        { onEvent: (_e, r) => patchLast(target, (m) => ({ ...m, content: r.text })) },
      );
      setTeam((t) => ({ ...t, stage: "done" }));
      patchLast(target, (m) => ({ ...m, content: final.text, streaming: false }));
    } catch (err) {
      setTeam((t) => ({ ...(t || {}), stage: "failed" }));
      handleError(target, err);
    }
  }

  async function send(text) {
    const question = (text ?? draft).trim();
    if (!question || isBusy) return;
    const target = selected;
    const history = historyOf(messages);
    setDrafts((d) => ({ ...d, [target]: "" }));
    setConversations((c) => ({
      ...c,
      [target]: [
        ...(c[target] || []),
        { role: "user", content: question },
        target === TEAM
          ? { role: "assistant", agent: ORCHESTRATOR.name, content: "", streaming: true, team: { stage: "planning" } }
          : { role: "assistant", agent: target, content: "", streaming: true },
      ],
    }));
    setBusyFor(target, true);
    try {
      if (target === TEAM) await askTeam(question, history);
      else await askAgent(target, question, history);
    } finally {
      setBusyFor(target, false);
    }
  }

  const select = (name) => {
    setSelected(name);
    setSidebarOpen(false);
  };

  return (
    <div className="app">
      <Sidebar selected={selected} onSelect={select} open={sidebarOpen} busy={busy} />
      {sidebarOpen && <div className="scrim" onClick={() => setSidebarOpen(false)} />}
      <main className="chat">
        <ChatHeader
          selected={selected}
          onMenu={() => setSidebarOpen(true)}
          canClear={messages.length > 0 && !isBusy}
          onClear={() => setConversations((c) => ({ ...c, [selected]: [] }))}
        />
        <section className="messages" aria-live="polite">
          {messages.length === 0 && (
            <div className="empty">
              <p>
                {selected === TEAM
                  ? "Ask a question that spans several areas. Marco will bring in the right experts."
                  : `Ask ${BY_NAME[selected].persona} anything about ${BY_NAME[selected].useFor}.`}
              </p>
              <div className="examples">
                {examples.map((ex) => (
                  <button key={ex} onClick={() => send(ex)}>
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <Message key={i} m={m} />
          ))}
          <div ref={endRef} />
        </section>
        {needPassword && (
          <form
            className="password"
            onSubmit={(e) => {
              e.preventDefault();
              setPassword(passwordInput);
              setNeedPassword(false);
              setPasswordInput("");
            }}
          >
            <label>
              App password
              <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} autoFocus />
            </label>
            <button type="submit">Save</button>
          </form>
        )}
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            value={draft}
            onChange={(e) => setDrafts((d) => ({ ...d, [selected]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={selected === TEAM ? "Ask the whole team…" : `Message ${BY_NAME[selected].persona}…`}
            rows={2}
            aria-label="Your question"
          />
          <button type="submit" disabled={!draft.trim() || isBusy}>
            {isBusy ? "Working…" : "Send"}
          </button>
        </form>
        <p className="footnote">
          Answers come from AI advisors using the project research (as of December 2026). Figures marked (est.) are assumptions. Check legal, tax and lease points with a licensed professional.
        </p>
      </main>
    </div>
  );
}
