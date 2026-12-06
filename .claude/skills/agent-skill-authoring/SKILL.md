---
name: agent-skill-authoring
description: "Conventions and the exact file formats for creating or improving Claude Code subagents (.claude/agents/*.md) and skills (.claude/skills/<name>/SKILL.md) in this project, plus the validation step. Use when adding, changing or reviewing an agent or a skill."
user-invocable: false
---

# Agent & skill authoring

## Subagent files: `.claude/agents/<name>.md`
```
---
name: kebab-case-name            # required, unique, no ":"
description: "When to delegate to this agent ..."   # required; say WHEN to use it
tools: Read, Grep, Glob, WebSearch, WebFetch   # omit Agent unless it must spawn others
model: inherit
color: blue                      # red|blue|green|yellow|purple|orange|pink|cyan
skills:                          # preloaded in full at startup (max 32)
  - project-research-library
  - expert-advice-format
  - <domain skills>
---
<system prompt in Markdown>
```
- Only `name` and `description` are required. Unknown fields are ignored silently, so spell them exactly (camelCase: `disallowedTools`, `maxTurns`, `permissionMode`).
- The body is the agent's whole system prompt (it does not get the main Claude Code prompt). It must be self-sufficient.
- Experts must **not** have `Agent` in `tools` (only the orchestrator delegates). That keeps the nesting depth shallow.

## Skill files: `.claude/skills/<name>/SKILL.md`
```
---
name: kebab-case-name
description: "What it does. Use when ..."   # key use case first; <=1,536 chars with when_to_use
user-invocable: false   # for background knowledge skills (hidden from the / menu)
---
<instructions / knowledge>
```
- Do **not** set `disable-model-invocation: true` on a skill that agents preload; it would stop the preload.
- Workflow skills that a user types (for example `/ask-experts`) use `disable-model-invocation: true`, `context: fork` and `agent: <agent-name>`, with `$ARGUMENTS` in the body.
- Keep SKILL.md focused (under ~150 lines). Put long reference material in supporting files in the same folder and link to them.

## House conventions for this project
- **Model ("brain")**: `opus` for deep strategy, legal and finance judgment; `sonnet` for most specialist work; `haiku` for fast, simple lookups and checklists. Set it explicitly (not `inherit`) and add a row with the reason to `docs/agent-brains.md`.
- **Persona**: every agent has a unique first name, a voice and a working style, in a `## Your persona` section right after the opening line, and its description starts with "<Name>, the <Role> ...". Persona affects tone only.
- **Knowledge folder**: every agent has `knowledge/<agent-name>/README.md` (what documents belong there) and a `## Your knowledge folder (read it first, every time)` section telling it to read that folder before answering. Copy the section from an existing agent and change the paths.
- **Domain experts** preload `project-research-library`, `expert-advice-format`, and their domain skills; tools are `Read, Grep, Glob, WebSearch, WebFetch` (+ `Bash` for quantitative roles).
- System prompt sections: Mission → What you own → How you work → Deliverables → Hand off to → Guardrails.
- Ground content in docs/ and cite it. Label estimates (est.).
- **Never** let two agents own the same responsibility. Check `expert-team-directory` for overlap before adding.

## Every change must keep these in sync
1. `.claude/agents/*.md` and `.claude/skills/*/SKILL.md`
2. `.claude/skills/expert-team-directory/SKILL.md` (agent list + routing guide)
3. `docs/expert-roster.md` (roles, skills, skill↔agent mapping)
4. `CLAUDE.md` (team overview, counts)
5. `knowledge/<agent-name>/README.md` for every agent, and `docs/agent-brains.md` (model, name, voice, working style)

## Validate
Run `python3 scripts/validate_team.py`. It checks frontmatter, unique names, that skill references resolve, that no preloaded skill disables model invocation, directory coverage, and the 10–50 agent limit. Fix every error before reporting done.
