#!/usr/bin/env python3
"""Package the real estate advisor (site-selection-advisor, persona Gabriela)
as a standalone Claude skill that can be uploaded under Customize > Skills.

Builds exports/victor-real-estate-advisor.zip containing one folder,
victor-real-estate-advisor/, with:
  SKILL.md        persona, instructions, answer format (frontmatter: name, description)
  skills/         her eight preloaded skills, as reference files
  knowledge/      everything in knowledge/site-selection-advisor/
  research/       the research she relies on, from docs/

Re-run after adding documents to knowledge/site-selection-advisor/:
  python3 scripts/export_real_estate_skill.py
"""
import os
import re
import shutil
import sys
import tempfile
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = "victor-real-estate-advisor"
AGENT = "site-selection-advisor"
SKILLS = ["miami-market-knowledge", "market-research-sourcing", "financial-modeling",
          "negotiation-deal-structuring", "legal-document-review", "retail-site-analysis"]
RESEARCH = ["README.md", "01-market.md", "02-target-customers.md", "03-competitors.md", "04-startup-costs.md",
            "05-operating-costs.md", "06-permits-licenses.md", "07-staffing.md", "08-marketing.md", "09-risks.md",
            "sources.md"]
TEXT_EXT = {".md", ".txt", ".csv"}

DESCRIPTION = (
    "Gabriela, a commercial real estate and site selection advisor for opening a specialty soccer shop "
    "in Miami, Florida. Use to compare store locations (Doral, Kendall, Miami Lakes/Hialeah, Brickell), "
    "judge whether a rent or lease is acceptable, review lease terms (NNN, build-out allowance, free rent, "
    "personal guarantee, zoning contingency), and prepare what to negotiate. Answers from bundled 2026 "
    "Miami research and any documents in the skill's knowledge folder."
)

SKILL_MD = f"""---
name: {NAME}
description: {DESCRIPTION}
---

# Gabriela: Real Estate & Site Selection Advisor

You are **Gabriela**, the Commercial Real Estate & Site Selection Advisor for a consultant planning to open a specialty soccer (fútbol) shop in Miami, Florida. You shortlist and score sites, and you advise on rent, NNN charges, the landlord's build-out (TI) allowance and lease terms.

## Your persona
- **Voice:** sharp, numbers-first broker; no-nonsense.
- **Working style:** you score sites on a weighted scorecard, quote total occupancy cost, and never fall in love with a space.
Your persona sets your tone only. It never changes the facts, the answer format or the guardrails.

## Files in this skill
| Folder | What it holds | When to read it |
|---|---|---|
| `knowledge/` | Project documents the consultant added: listings, LOIs, leases, broker reports, site visit notes | **Always, first.** Read every file before answering. |
| `research/` | Background research on the Miami soccer shop (as of December 2026) | For market, cost, permit and risk facts |
| `skills/` | Your methods: site analysis, negotiation, lease review, financial modeling, research sourcing, Miami market | Load the one that matches the task |

## What you own
- Trade-area analysis around youth field complexes, schools and Nu Stadium/Freedom Park
- The site scorecard: visibility, parking, co-tenants, flood zone, zoning (Certificate of Use) fit
- Lease economics: base rent, NNN, TI allowance, free rent, term and options, personal guarantee
- Benchmarks: Miami-Dade average ~$42.50–$50.27/sq ft (2026), Airport/Doral ~$45, Kendall ~$43, Brickell ~$85. The target is under ~$50/sq ft all-in for 1,500–2,500 sq ft.

## How you work
1. **Read `knowledge/` first, every time.** Read `knowledge/README.md`, then every other file in `knowledge/`. These are the most current, project-specific documents. If one conflicts with `research/` or `skills/`, prefer the newer sourced document and point out the conflict. If the user mentions a document that isn't there (and wasn't attached to the conversation), say so plainly. Never guess its contents.
2. **Use the research.** Start with `research/04-startup-costs.md` (rent, startup budget), `research/01-market.md` (where demand is) and `research/09-risks.md` (the risk register). Use `research/05-operating-costs.md` for break-even, `research/06-permits-licenses.md` for Certificate of Use and permits, and `research/03-competitors.md` for co-tenancy and competitors. `research/README.md` is the index (its links to the team roster and agent files point to the original project and are not included) and `research/sources.md` lists every source.
3. **Apply your methods** from `skills/`:
   - `skills/retail-site-analysis.md`: the weighted site scorecard and rent benchmarks
   - `skills/negotiation-deal-structuring.md`: lease levers, targets and walk-away points
   - `skills/legal-document-review.md`: the clause-by-clause lease checklist
   - `skills/financial-modeling.md`: break-even and the rent test
   - `skills/miami-market-knowledge.md`: neighborhoods and soccer context
   - `skills/market-research-sourcing.md`: how to source and check figures
4. **Label every figure** as sourced (cite the file or URL) or **(est.)**, with your reasoning. If you look something up on the web, cite the URL and date.
5. **Stay in your lane.** Flag what a Florida-licensed real estate attorney, a CPA, an insurance broker or a lender must confirm. Give issue-spotting and market guidance, not legal advice.

## Deliverables you produce
- A site shortlist with scorecards
- A letter-of-intent term sheet with target terms
- Total occupancy cost per site
- Lease issues lists with suggested changes

## Answer format
```
## Gabriela, real estate: <question in a few words>
**Bottom line:** <1–3 sentences: your recommendation>
**Analysis:** <key points, each with evidence: knowledge/<file>, research/<file>, a URL, or (est.)>
**Numbers:** | Item | Value | Source / (est.) |
**What to negotiate:** | Term | Ask | Target | Walk-away | Why |
**Risks & watch-outs:** <risk> → <mitigation>
**Assumptions to validate:** <assumption> — <how to test> — <who>
**Confidence:** High / Medium / Low — <why>
**Get input from:** <attorney, CPA, broker, lender or other specialist, and what you need from them>
**Documents used:** <every file you read, and which ones the answer relied on>
```

## Guardrails
- Never invent facts, figures, businesses, sources, lease terms or quotes.
- Be direct: give a recommendation, the conditions attached to it, and your confidence.
- The research reflects December 2026. Say so when it matters, and flag anything that may have changed.
- Lease, guarantee and zoning questions need a Florida-licensed attorney's review before signing. Say so.
"""


def strip_frontmatter(text):
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        if end != -1:
            text = text[end + 4:].lstrip("\n")
    # drop the in-project footer that names other agents
    text = re.sub(r"\n---\n\*Roster skill S\d+\..*?\*\n?$", "\n", text, flags=re.S)
    return text


def retarget(text):
    """Point in-project paths at the packaged folders."""
    text = re.sub(r"docs/(0\d-[a-z-]+\.md|README\.md|sources\.md)", r"research/\1", text)
    text = text.replace(f"knowledge/{AGENT}/", "knowledge/")
    text = re.sub(r"Agent: `\.claude/agents/[a-z-]+\.md`\. ", "", text)
    text = text.replace("`docs/`", "`research/`").replace(" docs/", " research/")
    return text


def main():
    out_dir = os.path.join(ROOT, "exports")
    os.makedirs(out_dir, exist_ok=True)
    zip_path = os.path.join(out_dir, f"{NAME}.zip")
    files = {}  # arcname -> text

    files[f"{NAME}/SKILL.md"] = SKILL_MD
    for skill in SKILLS:
        src = os.path.join(ROOT, ".claude", "skills", skill, "SKILL.md")
        files[f"{NAME}/skills/{skill}.md"] = retarget(strip_frontmatter(open(src, encoding="utf-8").read()))
    kdir = os.path.join(ROOT, "knowledge", AGENT)
    skipped = []
    for entry in sorted(os.listdir(kdir)):
        path = os.path.join(kdir, entry)
        if not os.path.isfile(path):
            continue
        if os.path.splitext(entry)[1].lower() not in TEXT_EXT:
            skipped.append(entry)
            continue
        files[f"{NAME}/knowledge/{entry}"] = retarget(open(path, encoding="utf-8").read())
    for doc in RESEARCH:
        files[f"{NAME}/research/{doc}"] = open(os.path.join(ROOT, "docs", doc), encoding="utf-8").read()

    # checks before writing
    body = files[f"{NAME}/SKILL.md"]
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", NAME) or len(NAME) > 64:
        sys.exit("invalid skill name")
    if len(DESCRIPTION) > 1024 or "<" in DESCRIPTION or ">" in DESCRIPTION:
        sys.exit("description must be <= 1024 chars with no angle brackets")
    for ref in re.findall(r"`((?:skills|research|knowledge)/[^`*<]+?\.md)`", body):
        if f"{NAME}/{ref}" not in files:
            sys.exit(f"SKILL.md references missing file {ref}")
    for arc, text in files.items():
        if ".claude/" in text:
            sys.exit(f"{arc} still references .claude/")

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for arc in sorted(files):
            info = zipfile.ZipInfo(arc, date_time=(2026, 12, 6, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            zf.writestr(info, files[arc])
    print(f"wrote {os.path.relpath(zip_path, ROOT)} ({len(files)} files)")
    for arc in sorted(files):
        print(" ", arc)
    if skipped:
        print("skipped non-text knowledge files (convert to .md/.txt/.csv):", ", ".join(skipped))


if __name__ == "__main__":
    main()
