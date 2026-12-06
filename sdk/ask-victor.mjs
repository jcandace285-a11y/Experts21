#!/usr/bin/env node
// Ask Victor, the real estate advisor, a question with the Claude Agent SDK.
//
// "Victor" is the real estate advisor agent defined in
// .claude/agents/site-selection-advisor.md (its in-project persona is Gabriela).
// This script loads that file and the agent's knowledge folder
// (knowledge/site-selection-advisor/), registers them as a subagent definition,
// runs the agent as the main agent, and prints its answer.
//
// Usage:
//   node ask-victor.mjs "Should we sign a 5-year lease in Doral at $9,300/month?"
//   node ask-victor.mjs --check        # load and validate the agent, no API call
//
// Docs: https://code.claude.com/docs/en/agent-sdk/overview
//       https://code.claude.com/docs/en/agent-sdk/subagents

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

const AGENT_NAME = "site-selection-advisor";
const DISPLAY_NAME = "Victor (real estate advisor)";
const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const AGENT_FILE = join(PROJECT_ROOT, ".claude", "agents", `${AGENT_NAME}.md`);
const KNOWLEDGE_DIR = join(PROJECT_ROOT, "knowledge", AGENT_NAME);
const SKILLS_DIR = join(PROJECT_ROOT, ".claude", "skills");
const KNOWLEDGE_EXTENSIONS = new Set([".md", ".txt", ".csv"]);
const KNOWLEDGE_LIMIT_BYTES = 400_000; // keep the prompt a sensible size

// ---------- load the agent definition from .claude/agents/ ----------

// The agent files use a small, regular YAML subset: `key: value` lines and
// `key:` followed by `  - item` lists. Values may be JSON-style quoted strings.
function parseFrontmatter(text, file) {
  if (!text.startsWith("---\n")) throw new Error(`${file}: frontmatter must start on line 1`);
  const end = text.indexOf("\n---", 4);
  if (end === -1) throw new Error(`${file}: frontmatter is not closed`);
  const data = {};
  let listKey = null;
  for (const line of text.slice(4, end).split("\n")) {
    if (!line.trim()) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) {
      data[listKey].push(item[1].trim());
      continue;
    }
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) throw new Error(`${file}: cannot parse frontmatter line: ${line}`);
    const [, key, raw] = kv;
    if (raw === "") {
      data[key] = [];
      listKey = key;
    } else {
      data[key] = raw.startsWith('"') ? JSON.parse(raw) : raw;
      listKey = null;
    }
  }
  return { data, body: text.slice(end + 4).trim() };
}

function loadKnowledge() {
  if (!existsSync(KNOWLEDGE_DIR)) return { files: [], skipped: [], text: "" };
  const files = [];
  const skipped = [];
  let total = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir).sort()) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) {
        walk(path);
      } else if (!KNOWLEDGE_EXTENSIONS.has(extname(entry).toLowerCase())) {
        skipped.push(relative(PROJECT_ROOT, path));
      } else {
        const content = readFileSync(path, "utf8");
        total += Buffer.byteLength(content);
        if (total > KNOWLEDGE_LIMIT_BYTES) {
          skipped.push(`${relative(PROJECT_ROOT, path)} (over the ${KNOWLEDGE_LIMIT_BYTES}-byte limit)`);
        } else {
          files.push({ path: relative(PROJECT_ROOT, path), content });
        }
      }
    }
  };
  walk(KNOWLEDGE_DIR);
  const text = files
    .map((f) => `<knowledge_file path="${f.path}">\n${f.content.trim()}\n</knowledge_file>`)
    .join("\n\n");
  return { files, skipped, text };
}

export function loadVictor() {
  if (!existsSync(AGENT_FILE)) throw new Error(`Agent file not found: ${AGENT_FILE}`);
  const { data, body } = parseFrontmatter(readFileSync(AGENT_FILE, "utf8"), AGENT_FILE);
  for (const field of ["name", "description"]) {
    if (!data[field]) throw new Error(`${AGENT_FILE}: missing required field '${field}'`);
  }
  const tools = typeof data.tools === "string" ? data.tools.split(",").map((t) => t.trim()) : data.tools ?? [];
  const skills = Array.isArray(data.skills) ? data.skills : [];
  const missingSkills = skills.filter((s) => !existsSync(join(SKILLS_DIR, s, "SKILL.md")));
  if (missingSkills.length) throw new Error(`Skills not found in .claude/skills/: ${missingSkills.join(", ")}`);

  const knowledge = loadKnowledge();
  const knowledgeSection = knowledge.files.length
    ? `\n\n## Knowledge folder contents (loaded for you)\nThese are the files in \`knowledge/${AGENT_NAME}/\`, read from disk when this session started. You do not need to read them again. Cite them by path.\n\n${knowledge.text}`
    : "";

  /** @type {import("@anthropic-ai/claude-agent-sdk").AgentDefinition} */
  const definition = {
    description: data.description,
    prompt: body + knowledgeSection,
    tools,
    model: data.model,
    skills,
  };
  return { name: data.name, definition, knowledge, tools };
}

// ---------- run ----------

function printCheck({ name, definition, knowledge, tools }) {
  console.log(`Loaded ${DISPLAY_NAME} from ${relative(PROJECT_ROOT, AGENT_FILE)}`);
  console.log(`  name:        ${name}`);
  console.log(`  model:       ${definition.model}`);
  console.log(`  tools:       ${tools.join(", ")}`);
  console.log(`  skills (${definition.skills.length}):  ${definition.skills.join(", ")}`);
  console.log(`  description: ${definition.description.slice(0, 110)}...`);
  console.log(`  knowledge:   ${knowledge.files.length} file(s) from knowledge/${AGENT_NAME}/`);
  for (const f of knowledge.files) console.log(`               - ${f.path} (${Buffer.byteLength(f.content)} bytes)`);
  for (const s of knowledge.skipped) console.log(`               ! skipped ${s} (use .md, .txt or .csv)`);
  console.log(`  prompt:      ${definition.prompt.length} characters (system prompt + knowledge)`);
}

async function main() {
  const args = process.argv.slice(2);
  const victor = loadVictor();

  if (args.includes("--check")) {
    printCheck(victor);
    console.log("\nOK: the agent definition loads. No API call was made.");
    return;
  }

  const question = args.filter((a) => !a.startsWith("--")).join(" ").trim();
  if (!question) {
    console.error('Usage: node ask-victor.mjs "your question"   (or --check)');
    process.exit(2);
  }

  const { query } = await import("@anthropic-ai/claude-agent-sdk");
  console.error(`Asking ${DISPLAY_NAME}... (knowledge files: ${victor.knowledge.files.length})\n`);

  let answer = null;
  for await (const message of query({
    prompt: question,
    options: {
      cwd: PROJECT_ROOT, // so docs/, knowledge/ and .claude/ resolve
      settingSources: ["project"], // load .claude/skills (his preloaded skills) and CLAUDE.md
      agents: { [victor.name]: victor.definition },
      agent: victor.name, // run Victor as the main agent: he answers directly
      allowedTools: victor.tools, // auto-approve his read-only tools
      permissionMode: "dontAsk", // anything else is denied, never prompted
      maxTurns: 30,
    },
  })) {
    if (message.type === "result") {
      if (message.subtype === "success" && !message.is_error) {
        answer = message.result;
        console.error(
          `\n[done in ${(message.duration_ms / 1000).toFixed(1)}s, ${message.num_turns} turns, $${message.total_cost_usd.toFixed(4)}]`,
        );
      } else {
        const detail = message.errors?.join("; ") || message.result || message.subtype;
        throw new Error(`Victor could not finish: ${detail}`);
      }
    }
  }
  if (answer === null) throw new Error("No answer was returned.");
  console.log(answer);
}

main().catch((err) => {
  const msg = String(err?.message ?? err);
  console.error(`\nError: ${msg}`);
  if (/api key|authenticat|401|not logged in|x-api-key/i.test(msg)) {
    console.error("Check that ANTHROPIC_API_KEY is set to a valid key in this shell (see sdk/README.md).");
  }
  process.exit(1);
});
