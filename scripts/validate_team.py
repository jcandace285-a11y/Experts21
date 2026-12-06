#!/usr/bin/env python3
"""Validate the expert team in .claude/agents and .claude/skills.

Checks that every agent and skill file parses, names are unique and valid,
every skill an agent preloads exists and can be preloaded, every agent is in
the team directory, every skill is preloaded by an agent or is a slash command (warning only),
every agent has an explicit model, a unique persona name and a
knowledge folder it is told to read, and the team has 10-50 agents.

Usage: python3 scripts/validate_team.py   (exit code 1 on any error)
"""
import os
import re
import sys

try:
    import yaml
except ImportError:  # pragma: no cover
    sys.exit("PyYAML is required: pip install pyyaml")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AGENTS = os.path.join(ROOT, ".claude", "agents")
SKILLS = os.path.join(ROOT, ".claude", "skills")
DIRECTORY = os.path.join(SKILLS, "expert-team-directory", "SKILL.md")
NAME_RE = re.compile(r"^[a-z0-9][a-z0-9-]*$")
AGENT_FIELDS = {"name", "description", "tools", "disallowedTools", "model", "permissionMode", "maxTurns",
                "autoCompactWindow", "skills", "mcpServers", "hooks", "memory", "background", "omitClaudeMd",
                "effort", "isolation", "color", "initialPrompt", "experimental"}
SKILL_FIELDS = {"name", "description", "when_to_use", "argument-hint", "arguments", "disable-model-invocation",
                "user-invocable", "allowed-tools", "disallowed-tools", "model", "effort", "context", "agent",
                "background", "hooks", "paths", "shell", "metadata", "license", "compatibility"}
COLORS = {"red", "blue", "green", "yellow", "purple", "orange", "pink", "cyan"}

errors, warnings = [], []


def frontmatter(path):
    text = open(path, encoding="utf-8").read()
    if not text.startswith("---\n"):
        errors.append(f"{path}: frontmatter must start on line 1")
        return None, ""
    end = text.find("\n---", 4)
    if end == -1:
        errors.append(f"{path}: frontmatter is not closed")
        return None, ""
    try:
        data = yaml.safe_load(text[4:end]) or {}
    except yaml.YAMLError as exc:
        errors.append(f"{path}: YAML does not parse: {exc}")
        return None, ""
    return data, text[end + 4:].strip()


def as_list(value):
    if value is None:
        return []
    if isinstance(value, str):
        return [v.strip() for v in value.split(",") if v.strip()]
    return list(value)


skills = {}
for entry in sorted(os.listdir(SKILLS)):
    path = os.path.join(SKILLS, entry, "SKILL.md")
    if not os.path.isfile(path):
        errors.append(f".claude/skills/{entry}: missing SKILL.md")
        continue
    data, body = frontmatter(path)
    if data is None:
        continue
    rel = os.path.relpath(path, ROOT)
    for key in set(data) - SKILL_FIELDS:
        errors.append(f"{rel}: unknown field '{key}' (Claude Code ignores it)")
    name = data.get("name", entry)
    if name != entry:
        errors.append(f"{rel}: name '{name}' should match folder '{entry}'")
    if not NAME_RE.match(entry):
        errors.append(f"{rel}: folder name must be lowercase kebab-case")
    if not data.get("description"):
        errors.append(f"{rel}: missing description")
    elif len(str(data["description"])) + len(str(data.get("when_to_use", ""))) > 1536:
        warnings.append(f"{rel}: description + when_to_use over 1,536 chars will be truncated")
    if not body:
        errors.append(f"{rel}: empty body")
    if data.get("context") == "fork" and not data.get("agent"):
        warnings.append(f"{rel}: context: fork without agent uses the general-purpose agent")
    skills[entry] = data

agents = {}
first_names = {}
for entry in sorted(os.listdir(AGENTS)):
    if not entry.endswith(".md"):
        continue
    path = os.path.join(AGENTS, entry)
    rel = os.path.relpath(path, ROOT)
    data, body = frontmatter(path)
    if data is None:
        continue
    for key in set(data) - AGENT_FIELDS:
        errors.append(f"{rel}: unknown field '{key}' (Claude Code ignores it)")
    name = data.get("name")
    if not name:
        errors.append(f"{rel}: missing name (Claude Code treats the file as documentation)")
        continue
    if not NAME_RE.match(name):
        errors.append(f"{rel}: name '{name}' must be lowercase kebab-case")
    if name in agents:
        errors.append(f"{rel}: duplicate agent name '{name}'")
    if name + ".md" != entry:
        warnings.append(f"{rel}: file name differs from agent name '{name}'")
    if not data.get("description"):
        errors.append(f"{rel}: missing description (Claude Code skips the file)")
    if data.get("color") and data["color"] not in COLORS:
        errors.append(f"{rel}: color '{data['color']}' is not one of {sorted(COLORS)}")
    if not body:
        errors.append(f"{rel}: empty system prompt")
    preload = as_list(data.get("skills"))
    if len(preload) > 32:
        errors.append(f"{rel}: more than 32 preloaded skills")
    for skill in preload:
        if skill not in skills:
            errors.append(f"{rel}: preloads unknown skill '{skill}'")
        elif str(skills[skill].get("disable-model-invocation", "")).lower() in ("true", "yes", "on", "1"):
            errors.append(f"{rel}: skill '{skill}' sets disable-model-invocation and cannot be preloaded")
    if data.get("model") not in ("opus", "sonnet", "haiku"):
        errors.append(f"{rel}: model must be set explicitly to opus, sonnet or haiku (see docs/agent-brains.md)")
    if not os.path.isfile(os.path.join(ROOT, "knowledge", name, "README.md")):
        errors.append(f"{rel}: missing knowledge/{name}/README.md")
    if f"knowledge/{name}/" not in body:
        errors.append(f"{rel}: system prompt does not tell the agent to read knowledge/{name}/")
    if "## Your persona" not in body:
        errors.append(f"{rel}: missing '## Your persona' section")
    else:
        persona = re.search(r"\*\*Name:\*\* (\S+)", body)
        if persona:
            first_names.setdefault(persona.group(1), []).append(name)
    tools = as_list(data.get("tools"))
    if "Agent" in tools and name != "expert-orchestrator":
        errors.append(f"{rel}: only expert-orchestrator may have the Agent tool")
    agents[name] = data

for skill, data in skills.items():
    target = data.get("agent")
    if target and target not in agents:
        errors.append(f".claude/skills/{skill}: agent '{target}' does not exist")
used = {s for a in agents.values() for s in as_list(a.get("skills"))}
for skill, data in skills.items():
    slash_command = str(data.get("disable-model-invocation", "")).lower() in ("true", "yes", "on", "1")
    if skill not in used and not data.get("context") and not slash_command:
        warnings.append(f".claude/skills/{skill}: not preloaded by any agent")

if os.path.isfile(DIRECTORY):
    directory = open(DIRECTORY, encoding="utf-8").read()
    for name in agents:
        if f"`{name}`" not in directory:
            errors.append(f"expert-team-directory: agent '{name}' is not listed")
    for listed in set(re.findall(r"^\| `([a-z0-9-]+)` \|", directory, re.M)) - set(agents):
        errors.append(f"expert-team-directory: lists '{listed}', which has no agent file")
else:
    errors.append("missing .claude/skills/expert-team-directory/SKILL.md")

for first, owners in first_names.items():
    if len(owners) > 1:
        errors.append(f"persona name '{first}' is used by more than one agent: {owners}")
brains = os.path.join(ROOT, "docs", "agent-brains.md")
if os.path.isfile(brains):
    brains_text = open(brains, encoding="utf-8").read()
    for name in agents:
        if f"`{name}`" not in brains_text:
            errors.append(f"docs/agent-brains.md: agent '{name}' is not listed")
else:
    errors.append("missing docs/agent-brains.md")

if not 10 <= len(agents) <= 50:
    errors.append(f"team has {len(agents)} agents; it must have 10-50")

for w in warnings:
    print(f"WARN  {w}")
for e in errors:
    print(f"ERROR {e}")
print(f"{len(agents)} agents, {len(skills)} skills, {len(errors)} errors, {len(warnings)} warnings")
sys.exit(1 if errors else 0)
