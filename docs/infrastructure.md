# Infrastructure & Tooling — Cinematic Homepage Studio (V4)

## 1. Execution Runtimes & Script Parity

All Phase 01 and Phase 02 state/validation automation uses zero-dependency CLI scripts runnable directly via **Node.js (`.mjs`, primary — verified on Node v22.19.0)**. Phase 01 also ships drop-in **Python 3 (`.py`)** equivalents with identical flags:

| Script | Responsibility | Key CLI Flags |
| :--- | :--- | :--- |
| `scripts/update-requirements.mjs` / `.py` | Phase 01 init, sparse JSON delta updates, `change-history.jsonl` append, Markdown rendering, baseline approval | `--init`, `--ensure-init`, `--payload-stdin`, `--payload-file`, `--auto-review-mvr`, `--render-doc`, `--approve`, `--mark-passed` |
| `scripts/validate-requirements.mjs` / `.py` | Phase 01 Gate A (`mvr`) & Gate B (`final`) schema, revision, and artifact checks | `--state-dir`, `--mode mvr\|final`, `--mark-passed` |
| `scripts/update-design.mjs` | Phase 02 init, atomic multi-file delta patch (`workflow-state.json`, `design-tokens.json`, `ART-DIRECTION.md`), `tokens_merge`, `CUSTOM_NOTES` SHA-256 guard, rollback on validation failure | `--root`, `--init`, `--ensure-init`, `--patch`, `--payload-stdin`, `--dry-run`, `--validate-tokens`, `--validate-draft`, `--approve`, `--mark-passed` |
| `scripts/validate-design.mjs` | Phase 02 WCAG AA contrast calculator, nested `#/colors/...` pointer resolution, typography/layout schema, SVG `<g id="SEC-...">` & security checks, WebP/PNG/JPEG header & dimension decoder | `<docs_dir>`, `--tokens-only`, `--draft` |

## 2. Atomicity, Concurrency & Sandbox Behavior

- **Atomic Commits & Rollback:** `update-design.mjs` acquires `.design-update.lock`, writes `.design-update-journal.json`, performs temp-file `renameSync` swaps across `design-tokens.json`, `ART-DIRECTION.md`, and `workflow-state.json`, and rolls back automatically if `--validate-tokens`, `--validate-draft`, or `--mark-passed` fails.
- **Windows Terminal Sandbox:** Commands inside the agent sandbox have access to the active workspace and `<appDataDir>/brain/<conversation-id>/`. When a skill installed in an external project calls scripts or headless Chrome outside sandbox permissions (`EPERM` / `Access is denied`), the agent retries only that command with `BypassSandbox: true`.

## 3. Benchmark & Token Telemetry Pipeline (`benchmarks/`)

| Tool | Purpose |
| :--- | :--- |
| `benchmarks/run-phase01-benchmark.mjs` | Offline E2E Phase 01 CLI benchmark (`A`, `B`, `C`, `D`) measuring file token footprints and latency; saves `benchmarks/latest-report.json`. |
| `benchmarks/run-phase02-benchmark.mjs` | Offline E2E Phase 02 CLI benchmark (`P2-A`, `P2-C`, `P2-D`) covering `tokens_merge`, contrast failure detection, CTA sync, and Gate B. |
| `benchmarks/inspect-transcript.mjs` | Parses Antigravity's local `transcript.jsonl` (`input_tokens`, `cache_read_tokens`, `output_tokens`, `tool_calls`, `peak_context_tokens`) and logs directly to `benchmarks/runs.jsonl` (`--log`). |
| `benchmarks/log-run.mjs` | Manual telemetry logger & `--summary` comparison table across runs in `benchmarks/runs.jsonl`. |
