// Netlify Function: the only code that talks to the Claude API.
// The API key is read from the ANTHROPIC_API_KEY environment variable set in
// Netlify and never reaches the browser.
//
// POST /api/chat   body: { mode, ... }   response: newline-delimited JSON events
//   mode "chat"        { agent, messages }            talk to one agent (also used for each
//                                                     expert in team mode)
//   mode "plan"        { messages }                    the orchestrator picks experts and briefs
//   mode "synthesize"  { messages, framing, answers }  the orchestrator merges expert answers
//
// Events: {type:"text",text} | {type:"plan",plan} | {type:"done",stop_reason,usage} | {type:"error",message}
// Responses stream, so each call can run up to Netlify's 60-second streaming limit.

import Anthropic from "@anthropic-ai/sdk";
import team from "../../generated/server-team.json" with { type: "json" };

const ORCHESTRATOR = "expert-orchestrator";
const MODELS = {
  opus: process.env.MODEL_OPUS || "claude-opus-5-5",
  sonnet: process.env.MODEL_SONNET || "claude-sonnet-5-5",
  haiku: process.env.MODEL_HAIKU || "claude-haiku-5-5",
};
const MAX_MESSAGES = 40;
const MAX_CHARS = 120_000; // total characters of conversation accepted per request
const MAX_EXPERTS = 5;
const EXPERTS = Object.keys(team.agents).filter((n) => n !== ORCHESTRATOR);

class BadRequest extends Error {}

function systemFor(agent) {
  // Two cached blocks: the research (identical for every agent, so one cache entry
  // serves the whole team) and then the agent's own prompt, skills and knowledge.
  return [
    { type: "text", text: team.research, cache_control: { type: "ephemeral" } },
    { type: "text", text: team.agents[agent].system, cache_control: { type: "ephemeral" } },
  ];
}

function checkMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) throw new BadRequest("messages must be a non-empty array");
  if (messages.length > MAX_MESSAGES) throw new BadRequest(`too many messages (max ${MAX_MESSAGES}); start a new conversation`);
  let chars = 0;
  const clean = messages.map((m, i) => {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string" || !m.content.trim()) {
      throw new BadRequest(`message ${i} must be {role: "user"|"assistant", content: non-empty string}`);
    }
    chars += m.content.length;
    return { role: m.role, content: m.content };
  });
  if (chars > MAX_CHARS) throw new BadRequest("conversation is too long; start a new conversation");
  if (clean[0].role !== "user" || clean.at(-1).role !== "user") throw new BadRequest("conversation must start and end with a user message");
  for (let i = 1; i < clean.length; i++) {
    if (clean[i].role === clean[i - 1].role) throw new BadRequest("user and assistant messages must alternate");
  }
  return clean;
}

const PLAN_SCHEMA = {
  type: "object",
  properties: {
    framing: { type: "string", description: "The decision being made and what a good answer must cover, in 1-3 sentences." },
    experts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          agent: { type: "string", enum: EXPERTS },
          brief: { type: "string", description: "The expert's sub-question, what to deliver, and which research files matter." },
        },
        required: ["agent", "brief"],
        additionalProperties: false,
      },
    },
  },
  required: ["framing", "experts"],
  additionalProperties: false,
};

function planPrompt(question) {
  return `You are running in the web app's team mode. Plan a consultation for the consultant's latest question (the earlier conversation, if any, is context).

The app will run the experts you choose in parallel, each with your brief and the question, and then send you their answers to synthesize. You do not answer the question yet.
- Choose the smallest set of experts that covers the question: usually 2-4, at most ${MAX_EXPERTS}. Use the routing guide in your expert-team-directory skill.
- Include devils-advocate when the question commits money, signs a contract or is a go/no-go decision.
- Each brief names the sub-question, what to deliver, and which research files matter. Ask each expert to be concise (about 300-500 words) and to use the standard answer format.

Latest question:
${question}`;
}

function synthesisPrompt(question, framing, answers) {
  const blocks = answers
    .map((a) => `<expert_answer agent="${a.agent}" persona="${team.agents[a.agent].persona}">\n${a.text}\n</expert_answer>`)
    .join("\n\n");
  return `You are running in the web app's team mode. The experts you chose have answered. Synthesize one combined answer to the consultant's question, following your orchestration playbook.

Question: ${question}
Framing: ${framing || "(none)"}

${blocks}

Write the combined answer: the bottom line first, then where the experts agree, any conflicts and how you resolve them (or the decision the consultant must make), the key numbers with sources or (est.), risks, next steps with owners, and your confidence. Credit experts by persona name. Keep dissent visible. Do not add figures that neither the experts nor the research support. If an expert's answer is missing or cut off, say so.`;
}

function checkAnswers(answers) {
  if (!Array.isArray(answers) || answers.length === 0 || answers.length > MAX_EXPERTS + 1) throw new BadRequest("answers must be a non-empty array");
  return answers.map((a) => {
    if (!a || !EXPERTS.includes(a.agent) || typeof a.text !== "string") throw new BadRequest("each answer needs a known agent and text");
    return { agent: a.agent, text: a.text.slice(0, 20_000) || "(no answer)" };
  });
}

// Build the Claude request for a mode. Returns the params plus a post-processor.
function buildRequest(body) {
  const mode = body?.mode;
  if (mode === "chat") {
    const agent = body.agent;
    if (!team.agents[agent]) throw new BadRequest(`unknown agent '${agent}'`);
    const messages = checkMessages(body.messages);
    const brief = body.concise === true; // team-mode expert call: keep it short and fast
    return {
      params: {
        model: MODELS[team.agents[agent].model],
        max_tokens: brief ? 6000 : 12000,
        system: systemFor(agent),
        messages,
        output_config: { effort: brief ? "low" : "medium" },
      },
    };
  }
  if (mode === "plan") {
    const messages = checkMessages(body.messages);
    const last = messages.at(-1);
    return {
      plan: true,
      params: {
        model: MODELS[team.agents[ORCHESTRATOR].model],
        max_tokens: 6000,
        system: systemFor(ORCHESTRATOR),
        messages: [...messages.slice(0, -1), { role: "user", content: planPrompt(last.content) }],
        output_config: { effort: "low", format: { type: "json_schema", schema: PLAN_SCHEMA } },
      },
    };
  }
  if (mode === "synthesize") {
    const messages = checkMessages(body.messages);
    const answers = checkAnswers(body.answers);
    const framing = typeof body.framing === "string" ? body.framing.slice(0, 2000) : "";
    const last = messages.at(-1);
    return {
      params: {
        model: MODELS[team.agents[ORCHESTRATOR].model],
        max_tokens: 12000,
        system: systemFor(ORCHESTRATOR),
        messages: [...messages.slice(0, -1), { role: "user", content: synthesisPrompt(last.content, framing, answers) }],
        output_config: { effort: "medium" },
      },
    };
  }
  throw new BadRequest(`unknown mode '${mode}'`);
}

function parsePlan(text) {
  let plan;
  try {
    plan = JSON.parse(text);
  } catch {
    throw new Error("the orchestrator did not return a valid plan; try again");
  }
  const seen = new Set();
  const experts = (plan.experts || [])
    .filter((e) => EXPERTS.includes(e.agent) && !seen.has(e.agent) && seen.add(e.agent))
    .slice(0, MAX_EXPERTS);
  if (experts.length === 0) throw new Error("the orchestrator picked no experts; try rephrasing the question");
  return { framing: String(plan.framing || ""), experts };
}

const json = (status, data) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

function friendlyError(err) {
  if (err instanceof Anthropic.APIError) {
    if (err.status === 401) return "The Claude API rejected the API key. Check ANTHROPIC_API_KEY in Netlify and redeploy.";
    if (err.status === 429) return "Rate limited by the Claude API. Wait a moment and try again.";
    if (err.status === 529 || err.status >= 500) return "The Claude API is busy or unavailable. Try again shortly.";
    return `Claude API error ${err.status}: ${err.message}`;
  }
  return err?.message || String(err);
}

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Use POST" });

  // Optional shared password, so a public URL can't spend your API key.
  const password = process.env.APP_PASSWORD;
  if (password && req.headers.get("x-app-password") !== password) {
    return json(401, { error: "password required", passwordRequired: true });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return json(500, { error: "ANTHROPIC_API_KEY is not set. Add it in Netlify under Project configuration > Environment variables, then redeploy." });
  }

  let request;
  try {
    request = buildRequest(await req.json());
  } catch (err) {
    return json(400, { error: err instanceof BadRequest ? err.message : "invalid JSON body" });
  }

  const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (event) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      try {
        const stream = client.messages.stream(request.params, { signal: req.signal });
        let text = "";
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            text += event.delta.text;
            if (!request.plan) send({ type: "text", text: event.delta.text });
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") throw new Error("The model declined to answer this request.");
        if (request.plan) {
          if (final.stop_reason === "max_tokens") throw new Error("the plan was cut off; try again");
          send({ type: "plan", plan: parsePlan(text) });
        }
        send({ type: "done", stop_reason: final.stop_reason, model: final.model, usage: final.usage });
      } catch (err) {
        if (!req.signal?.aborted) send({ type: "error", message: friendlyError(err) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
};

export const config = { path: "/api/chat", method: "POST" };
