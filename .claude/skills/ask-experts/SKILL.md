---
name: ask-experts
description: "Ask the Miami soccer shop expert team a question; picks the experts, has them work in parallel and cross-check each other, and returns one combined answer."
argument-hint: "[your question]"
disable-model-invocation: true
---

# Ask the expert team

Run a full expert consultation on this question:

$ARGUMENTS

You are running the consultation from the main conversation, so you can launch the expert subagents yourself:

1. Load the `orchestration-playbook` and `expert-team-directory` skills with the Skill tool, and follow the playbook exactly.
2. **Frame** the question as a decision, then **select** the smallest set of experts that covers it (directory routing guide).
3. **Round 1:** launch the selected experts in parallel (several Agent calls in one message, `subagent_type` = the agent name). Write each brief so it stands alone, and ask for the expert advice format.
4. **Round 2:** where answers conflict or depend on each other, send the relevant experts the other experts' claims and ask them to reconcile.
5. **Challenge:** if the answer commits money or signs a contract, run `devils-advocate` on the draft.
6. **Synthesize** one answer in the playbook's synthesis format, crediting each expert, with sources, dissent and next steps.

For a large consultation you may hand steps 2 and 6 to the `expert-orchestrator` subagent. If it returns a DISPATCH PLAN, run the experts it lists, then pass their answers back to it for synthesis.
