# Experts21: Miami Soccer Shop Advisory Team

This project is a team of AI expert agents that advise a consultant on opening a specialty soccer shop in Miami, Florida. Everything lives in this repository.

## Layout
| Path | What it is |
|---|---|
| `docs/` | The research (market, customers, competitors, costs, permits, staffing, marketing, risks). Start at `docs/README.md`. |
| `docs/expert-roster.md` | The roster: 28 expert roles, 31 skills, and which agent uses which skill |
| `.claude/agents/` | 30 subagents: the 28 roster experts + `expert-orchestrator` + `team-architect` |
| `.claude/skills/` | 38 skills: 31 roster skills (S01–S31), 5 support skills, 2 slash commands |
| `knowledge/<agent-name>/` | One folder per agent. Each agent reads its folder before answering, and the folder's README says what documents belong there. |
| `docs/agent-brains.md` | Each agent's model (opus/sonnet/haiku) with the reason, and its first name, voice and working style |
| `exports/victor-real-estate-advisor.zip` | The real estate advisor (persona Gabriela) packaged as a standalone skill to upload under Claude's Customize > Skills. Rebuild it after changing her knowledge folder or skills with `python3 scripts/export_real_estate_skill.py`. |
| `sdk/` | A Node.js Claude Agent SDK script (`ask-victor.mjs`) that loads the real estate advisor and her knowledge folder and answers one question from the command line. See `sdk/README.md`. |
| `web/` + `netlify.toml` | A React web app for chatting with any expert or the whole team (through the orchestrator). The Claude API call runs in a Netlify Function, and the agents and knowledge folders are read at build time. Deploy steps are in `web/README.md`. Push after adding knowledge files so Netlify rebuilds. |
| `scripts/validate_team.py` | Checks that every agent and skill file parses and that the references between them are correct. Run it after any change to the team. |

## The team
- **28 domain experts** in Strategy, Merchandising, Sales, Real estate, Finance, Legal, Risk, Operations, Technology and Marketing. Each preloads its domain skills, plus `project-research-library` (where the research is and how to cite it) and `expert-advice-format` (a standard answer format, so answers can be merged). Experts are advisers: read-only plus web research, and `Bash` for the number-heavy roles.
- **`expert-orchestrator`** takes any question, picks the experts, runs them in parallel, has them reconcile conflicts, gets the devil's advocate to challenge money or contract decisions, and returns one combined answer.
- **`team-architect`** (meta agent) creates new agents and skills and improves existing ones. It keeps the directory, roster and this file in sync and runs the validator.
- **`devils-advocate`** stress-tests recommendations, and **`lead-consultant`** owns the go/no-go decision and the assumptions log.

Every agent has an explicit model: opus for strategy, legal and finance judgment; sonnet for most specialist work; haiku for quick lookups. Every agent also has a persona with a first name (for example, Sofía is the financial planning advisor and Víctor the devil's advocate), so you can ask for an agent by name. Each agent reads its `knowledge/<agent-name>/` folder before answering. See `docs/agent-brains.md`.

The full directory and routing guide is in `.claude/skills/expert-team-directory/SKILL.md`.

## How to use it
1. **`/ask-experts <question>`**: a full consultation run from the main conversation. This is the most reliable way.
2. **`claude --agent expert-orchestrator`**: start a session where the orchestrator is the main agent; every question you ask runs as a consultation.
3. **Ask one expert directly:** "Use the site-selection-advisor to compare Doral and Kendall", or @-mention the agent.
4. **`/improve-team <request>`**: have `team-architect` add or improve agents and skills.

## Instructions for Claude in this project
- For any question about the shop that spans more than one domain, run a consultation (follow `/ask-experts`) instead of answering alone.
- **Nesting limits:** some environments set `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`, so a subagent cannot start other subagents. If `expert-orchestrator`, running as a subagent, returns a **DISPATCH PLAN**:
  1. Launch the listed experts in parallel with their briefs.
  2. Send all of their answers back to `expert-orchestrator` (it may return a second plan for cross-review).
  3. Return its final synthesis.
- Only `expert-orchestrator` has the `Agent` tool. Experts never spawn other agents.
- The research is as of December 2026. Figures marked **(est.)** are assumptions, not facts. Never invent figures or sources.
- Users may call agents by first name; map names to agents with the directory's persona table.
- Do not edit `docs/` unless asked. After changing anything in `.claude/`, run `python3 scripts/validate_team.py`.
- Push only when asked. The user has asked for the team and research to be pushed to `main`.
