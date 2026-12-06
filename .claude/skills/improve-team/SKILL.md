---
name: improve-team
description: "Create new expert agents or skills, or improve existing ones, for the Miami soccer shop team; runs the team-architect meta agent."
argument-hint: "[what to add or improve]"
disable-model-invocation: true
context: fork
agent: team-architect
background: false
---

# Improve the expert team

Make this change to the expert team:

$ARGUMENTS

Follow the agent-skill-authoring skill: check the directory for overlap, write or edit the agent and skill files, update expert-team-directory, docs/expert-roster.md and CLAUDE.md, run `python3 scripts/validate_team.py`, and report exactly what changed.
