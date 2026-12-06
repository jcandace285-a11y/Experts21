// Browser side of the API. It only ever talks to our own Netlify Function at
// /api/chat; the Claude API key stays on the server.

const PASSWORD_KEY = "experts21.password";

export class PasswordRequired extends Error {}

export function setPassword(value) {
  if (value) localStorage.setItem(PASSWORD_KEY, value);
  else localStorage.removeItem(PASSWORD_KEY);
}

// POST to the function and call onEvent for each streamed event.
// Resolves with { text, plan, done } when the stream ends.
export async function callApi(payload, { onEvent, signal } = {}) {
  const headers = { "content-type": "application/json" };
  const password = localStorage.getItem(PASSWORD_KEY);
  if (password) headers["x-app-password"] = password;

  const res = await fetch("/api/chat", { method: "POST", headers, body: JSON.stringify(payload), signal });
  if (res.status === 401) throw new PasswordRequired("password required");
  if (!res.ok || !res.body) {
    let message = `Request failed (${res.status})`;
    try {
      message = (await res.json()).error || message;
    } catch {
      if (res.status === 404) message = "The API function was not found. Run the app with `netlify dev` locally, or deploy it to Netlify.";
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const result = { text: "", plan: null, done: null };
  const handle = (line) => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === "text") result.text += event.text;
    if (event.type === "plan") result.plan = event.plan;
    if (event.type === "done") result.done = event;
    if (event.type === "error") throw new Error(event.message);
    onEvent?.(event, result);
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      handle(buffer.slice(0, nl));
      buffer = buffer.slice(nl + 1);
    }
  }
  handle(buffer + decoder.decode());
  if (!result.done) {
    throw new Error("The answer was cut off before it finished (Netlify allows each request about 60 seconds). Try a narrower question.");
  }
  return result;
}
