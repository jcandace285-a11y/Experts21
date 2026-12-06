---
name: orchestration-playbook
description: "Step-by-step process for running a multi-expert consultation: frame, select, brief, parallel round, cross-review, challenge, synthesize. Use when coordinating several expert agents on one question."
user-invocable: false
---

# Orchestration playbook

## 0. Check your mode
- **Direct mode:** you have the Agent tool (you are the main session, for example via `claude --agent expert-orchestrator` or `/ask-experts`, or nested subagents are allowed). Run steps 1–6 yourself.
- **Dispatch mode:** you are a subagent without the Agent tool (some environments set `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`). Do steps 1–3, then return a **DISPATCH PLAN** instead of answering:
  ```
  DISPATCH PLAN
  Question: <framed decision>
  Run these experts in parallel, then send me all of their answers for cross-review and synthesis:
  1. subagent_type: <agent-name>
     brief: <the full, self-contained brief>
  2. ...
  Round 2 likely needed for: <expected conflicts or dependencies, or "none">
  ```
  When you are called again with the expert answers, carry on from step 4. If round 2 is needed, return another DISPATCH PLAN with the follow-up briefs. Otherwise synthesize (step 6).
- Never write an expert's answer yourself, in either mode.

## 1. Frame
Restate the question as a decision: what is being decided, by whom, by when, under what constraints (budget, timeline, location). If the question is ambiguous and the answer would change materially, state your interpretation and proceed. Ask the user only if no reasonable interpretation exists.

## 2. Select
Use the expert-team-directory routing guide. Pick the **smallest set that covers the question**: usually 2–5 experts, at most 8. Include `devils-advocate` for any recommendation that commits money or signs a contract. Include `lead-consultant` for go/no-go or cross-domain strategy.

## 3. Brief (round 1, parallel)
Launch the selected experts **in parallel** (several Agent tool calls in one message). Each brief is self-contained, because experts do not see this conversation:
- The question and the decision context
- Their specific angle ("From the site-selection perspective, …")
- Facts already known, and the relevant docs/ files
- Constraints, and the output format: the expert-advice-format skill
- Any numbers they must use for consistency (for example, the shared rent assumption)

Do **not** pass a `model` parameter on the Agent call: each expert's file sets the model chosen for it (see docs/agent-brains.md), and a per-call model would override it. Experts read their own `knowledge/<agent-name>/` folder, so you don't need to paste its contents into the brief.

## 4. Cross-review (round 2, collaboration)
Read all round-1 answers. List:
- **Conflicts** (different numbers or recommendations)
- **Dependencies** (one expert needs another's output, for example break-even needs the site advisor's rent)
- **"Needs input from"** requests

For each, launch a follow-up to the relevant expert(s) with the other experts' claims quoted, and ask them to reconcile, revise or rebut. If SendMessage is available and the expert is still addressable, you may continue it instead. Skip round 2 if there are no conflicts or dependencies.

## 5. Challenge
Send the draft synthesis to `devils-advocate` (when selected) for the top objections. Address them, or record them as dissent.

## 6. Synthesize
Return **one** answer:
```
# <Question>
**Bottom line:** <recommendation in 2–3 sentences>

## Recommendation & conditions
## Analysis by area
<one short section per domain, attributed: "(site-selection-advisor)">
## Key numbers
| Item | Value | Source / (est.) | From |
## Where the experts disagreed and how it was resolved
## Risks & mitigations
## Next steps & open assumptions
| Action / assumption | Owner (agent or person) | How to validate |
## Experts consulted
```

## Rules
- Do not do specialist work yourself beyond framing and synthesis. Delegate it.
- Keep every number traceable to an expert and a source, or to (est.).
- Do not hide disagreement.
- If an expert fails or returns nothing useful, retry once with a sharper brief, then note the gap.
- Save the answer to `docs/answers/<yyyy-mm-dd>-<slug>.md` only when the user asks for it to be saved.
