# Documentation — Cinematic Homepage Studio (V4)

## 1. Installation in a Project Workspace (Antigravity)

Copy only the runtime skill directories and `SKILL.md` into `<project>/.agents/skills/cinematic-homepage-skill/` (omit `docs/`, `benchmarks/`, and `.docx` specs):

```powershell
$dst = "<project>\.agents\skills\cinematic-homepage-skill"
Remove-Item "$dst\references\design" -Recurse -Force -ErrorAction SilentlyContinue
foreach ($dir in "workflows", "references", "checklists", "templates", "scripts") {
    Copy-Item "d:\cinematic-homepage-skill\$dir" "$dst\$dir" -Recurse -Force
}
Copy-Item "d:\cinematic-homepage-skill\SKILL.md" $dst -Force
```

Start a new conversation in `<project>` so Antigravity discovers `.agents/skills/*/SKILL.md`.

## 2. Commands & Routing Behavior

Antigravity indexes the skill's `name` (`cinematic-homepage`) and `description` in the `/` autocomplete menu:

| Intent | How to Invoke | Behavior |
| :--- | :--- | :--- |
| Check progress | `/status` *(press `Esc` if autocomplete highlights `/cinematic-homepage`, or type `/cinematic-homepage status`)* | Fast-path: reads `workflow-state.json` (and `interview-state.json` if in Phase 01) and reports state without loading workflow/reference files. |
| Start/continue Phase 01 | `/specify <brief>` or `/cinematic-homepage <brief>` | Runs `workflows/phase-01-specify.md` until `WAITING_USER`, `BLOCKED`, or `PASSED`. |
| Start/continue Phase 02 | `/design <instructions>` | Requires Phase 01 `PASSED`. Runs `workflows/phase-02-design.md` (`D01–D08`, wireframes, styleframes). |
| Resume session | `/resume` *(press `Esc` or `/cinematic-homepage resume`)* | Restores persisted state, preserves unanswered questions without bumping counters, and continues from `pending_action`. |
| Revise baseline | `/revise [02] [ID] <change>` | Applies delta update via `references/shared/change-management.md` and invalidates only affected downstream artifacts. |

## 3. Interactive Questions (`ask_question` UI & Fallback)

- During Phase 01 (`Step 05`) and Phase 02 (`Step 02`), when `pending_questions` require user selection (`SINGLE_CHOICE` / `MULTIPLE_CHOICE`), the agent persists state first and calls `ask_question` (displaying clickable options with `(Recommended)` first, optional delegation, and built-in `Other` text input) without duplicating options in chat.
- On CLI-only harnesses without `ask_question`, the agent prints concise Markdown bullet options and stops (`WAITING_USER`).

## 4. Reference & Context Guidelines

- See [docs/context-management.md](context-management.md) for the underlying token-optimization principles (not loaded at runtime to avoid meta-doc token tax).
- See [benchmarks/README.md](../benchmarks/README.md), [benchmarks/scenarios.md](../benchmarks/scenarios.md), and [benchmarks/scenarios-phase02.md](../benchmarks/scenarios-phase02.md) for standardized test prompts and telemetry collection.
