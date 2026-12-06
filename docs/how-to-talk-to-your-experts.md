# How to Talk to Your Experts

A quick guide to asking the Miami soccer shop advisory team questions in Claude Code. The full team list is in [expert-roster.md](expert-roster.md) and in `.claude/skills/expert-team-directory/SKILL.md`.

## 1. Ask the whole team (coordinated through the orchestrator)

The orchestrator reads your question and picks the right experts. They work in parallel, then reconcile any conflicts, and the devil's advocate challenges anything that commits money. You get back **one combined answer** that credits each expert, cites sources, shows where the experts disagreed, and lists next steps.

There are three ways to start a consultation:

**a. The slash command.** This is the most reliable way: it works even in environments where subagents can't start other subagents.
```
/ask-experts Should we open a storefront first, or start with team sales and e-commerce?
```

**b. Plain language that names the orchestrator.**
```
Use the expert-orchestrator to answer: what should our first-year marketing budget be, and where should it go?
```

**c. A whole session run by the orchestrator.** Start Claude Code with the orchestrator as the main agent, so every question you ask becomes a consultation:
```bash
claude --agent expert-orchestrator
```

## 2. Example prompts that bring in several experts

You can paste any of these after `/ask-experts`. The list after each prompt shows the experts the orchestrator will typically choose. It decides the final set itself.

### Example 1: Go/no-go on a location
```
/ask-experts We found a 2,000 sq ft space in Doral near Nu Stadium at $9,300/month all-in on a 5-year NNN lease with a personal guarantee. Should we sign? What terms should we push for, what has to be true first, and what are the deal-breakers?
```
**Likely experts:** site-selection-advisor, financial-planning-advisor, regulatory-counsel, risk-insurance-advisor, store-design-buildout-manager, devils-advocate.

### Example 2: The funding plan and the opening budget
```
/ask-experts We have $90K of our own money. Build us a funding plan for the opening: how much to borrow and from where, the opening inventory budget by category, and how many months of cash reserve we need to get through the first slow season.
```
**Likely experts:** financial-planning-advisor, funding-capital-advisor, merchandising-buyer, inventory-supply-planner, tax-accounting-advisor, devils-advocate.

### Example 3: Winning youth club uniform contracts
```
/ask-experts Design our plan to sign five Miami-Dade youth clubs to uniform contracts before next August. Cover the offer and pricing, which brands we can realistically supply, printing capacity for the August rush, online team stores, the legal rules for printing club logos, and the outreach timeline.
```
**Likely experts:** team-sales-director, vendor-relations-manager, print-production-lead, ecommerce-developer, ip-licensing-counsel, financial-planning-advisor.

### Example 4: The 90-day launch plan
```
/ask-experts Create a 90-day launch plan for a mid-July opening: hiring and training, systems setup, permits that must be done before opening day, the bilingual marketing campaign, and the grand opening event. Give one timeline with owners.
```
**Likely experts:** lead-consultant, talent-training-lead, retail-tech-architect, regulatory-counsel, brand-marketing-strategist, social-influencer-manager, community-events-manager.

**Tips for better consultations**
- Give the decision, the constraints (budget, timeline, location) and the format you want ("one page", "a table", "a timeline with owners").
- Ask "what has to be true for this to work?" to get conditions, not just a yes or no.
- Add "include the devil's advocate" to force a challenge round on any question.
- To keep a consultation small and fast: "consult only 2 experts, short answers".
- To keep the result: "save the answer to docs/answers/". The orchestrator only saves when you ask.

## 3. Ask one specific expert

Name the agent in plain language, or @-mention it. Claude Code then hands the question straight to that expert. You'll get its answer in the standard format: bottom line, analysis, numbers, risks, assumptions, confidence, and which other experts it needs input from.

```
Use the footwear-equipment-specialist to write a 10-step fitting checklist for youth players on artificial turf.
```
```
@regulatory-counsel What permits and licenses do we need, in what order, if the store is in the City of Doral?
```
```
Ask the devils-advocate to run a pre-mortem on the plan in docs/README.md: it's 18 months later and the shop failed. Why?
```
```
Have the tax-accounting-advisor explain how we charge sales tax on online orders shipped to other Florida counties.
```

**Which expert do I ask?** Use the routing guide in `.claude/skills/expert-team-directory/SKILL.md`, or just ask Claude: "Which of my experts should answer this?" If the question spans more than one domain, use `/ask-experts` instead.

**Ask by first name.** Every expert has a persona (see [agent-brains.md](agent-brains.md)), so you can say:
```
Ask Sofía (financial-planning-advisor) whether we can afford a $9,300/month lease.
```

**Give an expert your own documents.** Put files in `knowledge/<agent-name>/` (for example a real lease quote in `knowledge/site-selection-advisor/`). The expert reads that folder before every answer.

## 4. Change the team itself

The `team-architect` meta agent adds or improves agents and skills, keeps the roster in sync, and runs the validator:
```
/improve-team Add a "youth soccer club partnerships" knowledge skill with the real names of 20 Miami-Dade clubs, and give it to the team-sales-director and community-events-manager.
```
```
/improve-team The site-selection-advisor quoted Doral rents of $55–$63 while our research says ~$45. Update its skill with sourced 2026 figures and note the discrepancy.
```

## Quick reference

| I want to… | Type |
|---|---|
| Get one coordinated answer from the team | `/ask-experts <question>` |
| Make every question a team consultation | `claude --agent expert-orchestrator` |
| Ask one expert | `Use the <agent-name> to …` or `@<agent-name> …` |
| Add or improve experts and skills | `/improve-team <request>` |
| Check the team files are valid | `python3 scripts/validate_team.py` |
