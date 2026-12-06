#!/usr/bin/env node
// Build-time step: read the expert team from this repository and write two files.
//
//   src/generated/team.json        public: names, personas, roles, models (shipped to the browser)
//   generated/server-team.json     private: every agent's full system prompt (bundled into the
//                                  Netlify Function only, never into the browser)
//
// Sources, all read from the repo root (the folder above web/):
//   .claude/agents/*.md            agent definitions (frontmatter + system prompt)
//   .claude/skills/<name>/SKILL.md the skills each agent preloads
//   knowledge/<agent>/             each agent's knowledge folder (.md, .txt, .csv)
//   docs/                          the research every agent relies on
//
// Runs automatically before `npm run build` and `npm run dev`.

import { readFileSync, readdirSync, statSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(WEB, "..");
const AGENTS_DIR = join(ROOT, ".claude", "agents");
const SKILLS_DIR = join(ROOT, ".claude", "skills");
const KNOWLEDGE_DIR = join(ROOT, "knowledge");
const DOCS_DIR = join(ROOT, "docs");
const TEXT_EXT = new Set([".md", ".txt", ".csv"]);
const KNOWLEDGE_LIMIT_BYTES = 400_000; // per agent
const ORCHESTRATOR = "expert-orchestrator";
// The meta agent edits files in the repo; that makes no sense in a chat app.
const EXCLUDED = new Set(["team-architect"]);
// Research files every agent gets (docs/ minus the team-design documents).
const RESEARCH = ["README.md", "01-market.md", "02-target-customers.md", "03-competitors.md",
  "04-startup-costs.md", "05-operating-costs.md", "06-permits-licenses.md", "07-staffing.md",
  "08-marketing.md", "09-risks.md", "sources.md"];

const rel = (p) => relative(ROOT, p).split("\\").join("/");

function splitFrontmatter(text, file) {
  if (!text.startsWith("---\n")) throw new Error(`${rel(file)}: frontmatter must start on line 1`);
  const end = text.indexOf("\n---", 4);
  if (end === -1) throw new Error(`${rel(file)}: frontmatter is not closed`);
  return { data: parseYaml(text.slice(4, end)) ?? {}, body: text.slice(end + 4).trim() };
}

const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : String(v).split(",").map((s) => s.trim()).filter(Boolean));

function personaField(body, label) {
  const m = body.match(new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`));
  return m ? m[1].trim().replace(/\.$/, "") : "";
}

// "Gabriela, the Commercial Real Estate & Site Selection Advisor for the Miami ..." -> role
function roleFrom(description, persona) {
  let d = description.replace(new RegExp(`^${persona},\\s*the\\s+`), "");
  d = d.split(/ for the Miami| \(roster|\. /)[0];
  return d.replace(/\.$/, "");
}

function useFor(description) {
  const m = description.match(/Use (?:proactively )?for ([^.]+)\./);
  return m ? m[1] : "";
}

function readKnowledge(agent) {
  const dir = join(KNOWLEDGE_DIR, agent);
  const files = [];
  const skipped = [];
  let total = 0;
  const walk = (d) => {
    for (const entry of readdirSync(d).sort()) {
      const p = join(d, entry);
      if (statSync(p).isDirectory()) walk(p);
      else if (!TEXT_EXT.has(extname(entry).toLowerCase())) skipped.push(rel(p));
      else {
        const content = readFileSync(p, "utf8");
        total += Buffer.byteLength(content);
        if (total > KNOWLEDGE_LIMIT_BYTES) skipped.push(`${rel(p)} (over the size limit)`);
        else files.push({ path: rel(p), content });
      }
    }
  };
  if (existsSync(dir)) walk(dir);
  return { files, skipped };
}

function readSkill(name, agentFile) {
  const file = join(SKILLS_DIR, name, "SKILL.md");
  if (!existsSync(file)) throw new Error(`${rel(agentFile)} preloads unknown skill '${name}'`);
  return splitFrontmatter(readFileSync(file, "utf8"), file).body;
}

const WEB_PREAMBLE = (name) => `# How this chat works
You are answering in the Experts21 web chat app, not in Claude Code. Here you have no tools: you cannot read files, search the web, run code or start other agents. Everything you would normally read is already included in this system prompt:
- the project research from \`docs/\` (in the first part of this prompt),
- your preloaded skills (under "Your preloaded skills" below),
- every file in your knowledge folder \`knowledge/${name}/\` (under "Your knowledge folder" below).
Where your instructions tell you to read a file, use the copy included here and cite it by its path. If you need something that is not included (a document, a live web check), say so plainly and say how the consultant can get it. Never claim to have searched the web or opened a file that is not included here. Never invent figures or sources.

`;

function main() {
  const research = RESEARCH.map((f) => {
    const p = join(DOCS_DIR, f);
    if (!existsSync(p)) throw new Error(`missing research file docs/${f}`);
    return `<document path="docs/${f}">\n${readFileSync(p, "utf8").trim()}\n</document>`;
  }).join("\n\n");
  const researchPrompt = `# Project research (docs/, as of December 2026)
This is the shared research for the Miami specialty soccer shop project. Figures marked (est.) are assumptions, not facts.

${research}`;

  const publicAgents = [];
  const serverAgents = {};
  for (const entry of readdirSync(AGENTS_DIR).sort()) {
    if (!entry.endsWith(".md")) continue;
    const file = join(AGENTS_DIR, entry);
    const { data, body } = splitFrontmatter(readFileSync(file, "utf8"), file);
    const name = data.name;
    if (!name || !data.description) throw new Error(`${rel(file)}: missing name or description`);
    if (EXCLUDED.has(name)) continue;
    if (!["opus", "sonnet", "haiku"].includes(data.model)) throw new Error(`${rel(file)}: model must be opus, sonnet or haiku`);

    const persona = personaField(body, "Name");
    const skills = asList(data.skills);
    const knowledge = readKnowledge(name);
    const skillText = skills.map((s) => `<skill name="${s}">\n${readSkill(s, file)}\n</skill>`).join("\n\n");
    const knowledgeText = knowledge.files.length
      ? knowledge.files.map((f) => `<knowledge_file path="${f.path}">\n${f.content.trim()}\n</knowledge_file>`).join("\n\n")
      : "(empty)";

    serverAgents[name] = {
      model: data.model,
      persona,
      system: `${WEB_PREAMBLE(name)}# Your agent definition (.claude/agents/${entry})\n\n${body}\n\n# Your preloaded skills\n\n${skillText}\n\n# Your knowledge folder (knowledge/${name}/)\n\n${knowledgeText}`,
    };
    publicAgents.push({
      name,
      persona,
      role: roleFrom(data.description, persona),
      voice: personaField(body, "Voice"),
      style: personaField(body, "Working style"),
      model: data.model,
      useFor: useFor(data.description),
      skills,
      knowledge: knowledge.files.map((f) => f.path),
      skippedKnowledge: knowledge.skipped,
      isOrchestrator: name === ORCHESTRATOR,
    });
  }
  if (!serverAgents[ORCHESTRATOR]) throw new Error(`${ORCHESTRATOR} not found in .claude/agents/`);
  const personas = publicAgents.map((a) => a.persona);
  const dup = personas.find((p, i) => !p || personas.indexOf(p) !== i);
  if (dup !== undefined) throw new Error(`persona names must be present and unique (problem: '${dup}')`);

  mkdirSync(join(WEB, "src", "generated"), { recursive: true });
  mkdirSync(join(WEB, "generated"), { recursive: true });
  writeFileSync(join(WEB, "src", "generated", "team.json"), JSON.stringify({ agents: publicAgents }, null, 2));
  writeFileSync(join(WEB, "generated", "server-team.json"), JSON.stringify({ research: researchPrompt, agents: serverAgents }));

  const kfiles = publicAgents.reduce((n, a) => n + a.knowledge.length, 0);
  console.log(`team: ${publicAgents.length} agents, ${kfiles} knowledge files, research ${Math.round(researchPrompt.length / 1024)} KB`);
  for (const a of publicAgents) for (const s of a.skippedKnowledge) console.log(`  skipped ${s} (use .md, .txt or .csv)`);
}

main();
