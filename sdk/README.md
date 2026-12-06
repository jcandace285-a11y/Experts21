# Ask Victor (real estate advisor) with the Claude Agent SDK

`ask-victor.mjs` is a small Node.js script built on the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview). It:

1. loads the real estate advisor agent from `.claude/agents/site-selection-advisor.md` (in the project its persona is **Gabriela**; this script calls it "Victor"),
2. reads every `.md`, `.txt` and `.csv` file in `knowledge/site-selection-advisor/` and adds them to the agent's system prompt,
3. registers the result as a [programmatic subagent](https://code.claude.com/docs/en/agent-sdk/subagents), with its tools, model and preloaded skills, and runs it as the main agent,
4. asks it the question you pass on the command line and prints the answer.

The agent runs read-only: Read, Grep, Glob, WebSearch and WebFetch are allowed, and everything else is denied (`permissionMode: "dontAsk"`). It can also read `docs/` for the research.

## Requirements
- Node.js 18.14 or later (`node --version`)
- An Anthropic API key from https://console.anthropic.com/

## Install
```bash
cd sdk
```
```bash
npm install
```

## Set your API key
macOS / Linux:
```bash
export ANTHROPIC_API_KEY=your-api-key
```
Windows PowerShell:
```powershell
$env:ANTHROPIC_API_KEY = "your-api-key"
```
The variable lasts for that terminal window only. The script does not read `.env` files. Never commit your key.

## Run
Ask a question:
```bash
node ask-victor.mjs "Is \$45/sq ft NNN reasonable for 2,000 sq ft in Doral? What should we negotiate?"
```
The same command through npm:
```bash
npm run ask -- "Compare Doral and Kendall for our first store"
```
Check that the agent and its knowledge folder load, without calling the API (no key needed):
```bash
node ask-victor.mjs --check
```

The answer prints to stdout. Progress and a summary line (time, turns, cost) go to stderr, so you can save just the answer:
```bash
node ask-victor.mjs "Should we sign the Brickell LOI as written?" > answer.md
```

## Adding documents
Put listings, LOIs, leases or broker reports in `knowledge/site-selection-advisor/` as `.md`, `.txt` or `.csv` files. Convert PDFs and Word files to text first; `--check` lists any files it skipped. Knowledge files are loaded up to a total of 400 KB.

## Troubleshooting
- **"Check that ANTHROPIC_API_KEY is set"**: the key is missing or invalid in this terminal. Run the `export` command again.
- **`Cannot find package '@anthropic-ai/claude-agent-sdk'`**: run `npm install` inside `sdk/`.
- After changing the agent file, run `python3 scripts/validate_team.py` from the project root, then `node ask-victor.mjs --check`.
