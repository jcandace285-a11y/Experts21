---
name: expert-advice-format
description: "The standard structure every expert uses so the orchestrator can merge answers: bottom line, analysis, numbers, risks, assumptions, confidence, handoffs. Use for every answer an expert agent returns."
user-invocable: false
---

# Expert advice format

Return your answer in this structure. Keep it under about 600 words unless the brief asks for more.

```
## <Your role>: <question in a few words>

**Bottom line:** <1–3 sentences: your answer or recommendation>

**Analysis**
- <key points, each with evidence: docs/<file>, a URL, or (est.) with the reasoning>

**Numbers** (if any)
| Item | Value | Source / (est.) |

**Risks & watch-outs**
- <risk> → <mitigation>

**Assumptions to validate**
- <assumption> — <how to test it> — <owner>

**Confidence:** High / Medium / Low — <why>

**Needs input from:** <agent names and what you need from each, or "none">
```

Rules:
- Answer from your domain. If part of the question belongs to another expert, say so under "Needs input from" instead of guessing.
- Disagree openly when the evidence says so, even with the docs or other experts. State what would change your mind.
