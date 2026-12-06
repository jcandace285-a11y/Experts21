# Knowledge folder: Marco, Expert Orchestrator

Agent: `.claude/agents/expert-orchestrator.md`. Marco reads every file in this folder before answering any question.

## What belongs here
- Records of past consultations and the decisions taken (`docs/answers/` summaries)
- The consultant's standing preferences (budget ceilings, risk appetite, locations ruled out)
- Routing lessons: which expert combinations worked or missed something

Put documents here that are **newer or more specific** than the shared research in `docs/`: real quotes, signed documents, meeting notes, data exports. If a document is useful to several agents, put it in `docs/` instead, or copy just the relevant part here.

## How to add documents
- Use text formats the agent can read: Markdown (`.md`), CSV, or plain text. Convert PDFs and spreadsheets to text or CSV first.
- Name files `YYYY-MM-DD-topic.md` (for example `2027-01-15-lease-loi-doral.md`) so the newest version is obvious.
- Start each file with one line saying what it is, where it came from and when.
- Replace or delete out-of-date files rather than leaving conflicting versions.

## What does not belong here
- Passwords, API keys, bank or card numbers, or any other secrets.
- Personal data about customers, employees or minors beyond what the task strictly needs.
- Copies of `docs/` research, or material you are not allowed to share with the team.
