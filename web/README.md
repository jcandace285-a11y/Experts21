# Experts21 web app

A React web app for talking to the Miami soccer shop advisory team.

- **Sidebar:** every expert, with their first name, role, voice and model (opus, sonnet or haiku). Search by name or topic.
- **Chat:** talk to one expert. Each conversation is kept separately in your browser.
- **Ask the whole team:** Marco, the orchestrator, picks 2–5 experts and writes each a brief. They answer in parallel (you can open each answer), and Marco combines their answers into one.

Your Claude API key stays on the server. The browser only calls `/api/chat`, a Netlify Function, and the function reads the key from the `ANTHROPIC_API_KEY` environment variable you set in Netlify.

## How it is built

| Part | What it does |
|---|---|
| `scripts/build-team.mjs` | Runs before every build. It reads `.claude/agents/`, the skills each agent preloads (`.claude/skills/`), each agent's `knowledge/<agent>/` folder (`.md`, `.txt` and `.csv` files) and the research in `docs/`. It writes `src/generated/team.json` (names, personas and models, for the sidebar) and `generated/server-team.json` (each agent's full instructions, used only by the function). |
| `src/` | The React app (Vite). |
| `netlify/functions/chat.mjs` | The only code that calls the Claude API. It streams answers back. |
| `../netlify.toml` | Tells Netlify to build in `web/`, publish `web/dist` and deploy the function. You don't need to enter build settings in the Netlify UI. |

Agents use the model set in their file: `opus` → `claude-opus-5-5`, `sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`. To use other model IDs, set the `MODEL_OPUS`, `MODEL_SONNET` or `MODEL_HAIKU` environment variables in Netlify.

**Differences from Claude Code:**
- In the web app the agents have no tools. They can't search the web or open files.
- Their research, skills and knowledge files are built into their instructions instead, and they cite them by path.
- `team-architect` is left out, because it edits files in the repository.
- **After you add documents to a knowledge folder, push to GitHub.** Netlify rebuilds, and the agents see the new files.

## Deploy to Netlify (step by step)

1. **Get an API key.** Sign in at https://console.anthropic.com/, open **API keys**, and create a key. Copy it now: it is shown only once.
2. **Make sure this repository is on GitHub,** with `netlify.toml` at the root and the `web/` folder.
3. **Create the Netlify project.** Sign in at https://app.netlify.com/. Choose **Add new project → Import an existing project → GitHub**, authorize Netlify if asked, and pick this repository.
4. **Leave the build settings as they are.** Netlify reads them from `netlify.toml`: base directory `web`, build command `npm run build`, publish directory `dist`, functions `netlify/functions`. If the form shows empty fields, leave them empty.
5. **Add the API key before the first deploy.** On the same screen, choose **Add environment variables** (or after creating the project, go to **Project configuration → Environment variables → Add a variable**):
   - Key: `ANTHROPIC_API_KEY`
   - Value: your key
   - Mark it **secret** if offered.
   - Scopes: at least **Functions**.
6. *(Recommended)* **Add a password.** Add a second variable `APP_PASSWORD` with any password you choose. Without it, anyone who finds your site's URL can use your API key and run up charges. With it, the app asks for the password once and stores it in that browser.
7. **Deploy.** Click **Deploy**. The build log should show a line like `team: 29 agents, … knowledge files` and then `✓ built`.
8. **Open the site** at the URL Netlify shows (`https://<name>.netlify.app`). Ask one expert a short question, then try **Ask the whole team**.
9. **If you change a variable later,** go to **Deploys → Trigger deploy → Deploy project** so the function picks up the new value.

From then on, every push to `main` redeploys the site automatically.

### Troubleshooting
- **"ANTHROPIC_API_KEY is not set"**: add the variable (step 5), make sure Functions is in its scopes, then redeploy (step 9).
- **"The Claude API rejected the API key"**: the key is wrong or was revoked. Create a new one and update the variable.
- **"The answer was cut off"**: Netlify allows each streamed function call about 60 seconds. One-expert chats and each step of a team question are separate calls. A very long question can still hit the limit, so ask a narrower one.
- **Build fails with a parse or "unknown skill" error**: an agent or skill file is broken. Run `python3 scripts/validate_team.py` from the repository root.
- **Function logs:** in Netlify, open **Logs → Functions → chat**.

## Run it on your computer

You need Node.js 20 or later and the Netlify CLI, which runs the function locally next to the app.

```bash
cd web
```
```bash
npm install
```
```bash
npm install -g netlify-cli
```
macOS / Linux:
```bash
export ANTHROPIC_API_KEY=your-api-key
```
Windows PowerShell:
```powershell
$env:ANTHROPIC_API_KEY = "your-api-key"
```
```bash
npm run dev
```
`npm run dev` rebuilds the team data and starts `netlify dev`, which prints a local URL (usually http://localhost:8888). Plain `vite` serves the pages but not `/api/chat`.

To check the build without running anything:
```bash
npm run build
```

## Costs
Every message calls the Claude API on your account. Each request sends the agent's instructions together with the project research, about 20,000 tokens. Prompt caching makes repeat requests within a few minutes much cheaper. A team question makes 4–7 calls: the plan, one per expert, and the synthesis. Set spending limits in the Claude Console under **Settings → Limits**.
