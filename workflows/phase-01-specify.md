# Phase 01 — Specify & Clarify

## 1. Objective & Artifacts

Establish minimum viable requirements (MVR) for Phase 02 via adaptive extraction, recommendations, and progressive resolution without demanding downstream production specs prematurely. Store all project state exclusively in `<project>/docs/homepage/` (`interview-state.json`, `workflow-state.json`, `change-history.jsonl`, `REQUIREMENTS.md`).

## 2. Selective Resource Loading

Load a file **only** when entering its trigger condition. Never preload all references or read `.mjs`/`.py` source files.

| Resource | Load Only When |
| :--- | :--- |
| `references/specify/requirement-matrix.md` | Extracting, evaluating, or resolving `R01`–`R12` (Steps 02–04) |
| `references/specify/interview-rules.md` | Generating user questions or matching user answers (Steps 05–06) |
| `references/specify/change-management.md` | Handling `/revise`, conflicts, or edits to confirmed/approved state |
| `checklists/phase-01-gate.md` | `validate-requirements` fails ambiguously or CLI execution is unavailable |
| `templates/*` | Both Node.js and Python CLIs are unavailable (manual fallback only) |

## 3. Deterministic CLI Reference

Execute from project workspace root (`<skill>` = skill root). Use `node ...mjs` by default (drop-in `.py` scripts with identical flags also exist). Do **not** read script source or template files unless debugging, and do **not** create temporary `*_payload.json` files in the project workspace (pipe JSON via `--payload-stdin`).

- **1-Call Init + Delta + MVR Review Check + Render (Steps 01–07):**
  ```powershell
  @'
  {
    "reason": "Short summary",
    "requirements": {
      "R01": {"status": "CONFIRMED", "maturity": "INITIAL", "value": "...", "source": "user"}
    }
  }
  '@ | node "<skill>/scripts/update-requirements.mjs" --state-dir docs/homepage --ensure-init --payload-stdin --auto-review-mvr --render-doc
  ```
  - Optional top-level keys (include only when non-default): `change_type` (`ENRICHMENT` default | `REFINEMENT` | `MATERIAL_CHANGE` | `CONFLICT` | `CLARIFICATION` | `NO_CHANGE`), `increment_round`, `pending_questions`, `remove_question_ids`, `deferred_decisions`, `blockers`, `review`, `pending_action`, `phase_status`.
  - Optional per-requirement keys (include only when non-empty): `constraints`, `assumptions`, `rationale`, `delegated_scope` (required if `DELEGATED`), `deferred` (`{detail, reason, resolution_deadline, affected_phases}` — required if `DEFERRED`).
  - `--ensure-init`: auto-initializes state if `interview-state.json` is absent (saves separate `--init` call).
  - `--auto-review-mvr`: checks Gate A automatically; if MVR passes and `pending_questions` is empty, transitions to `review.status = "PENDING_APPROVAL"`, `pending_action = "REVIEW_REQUIREMENTS"`, `phase_status = "WAITING_USER"` in the same call.
  - `--render-doc`: deterministically writes `docs/homepage/REQUIREMENTS.md` and stamps `published_revision`. **Never re-read `REQUIREMENTS.md` afterwards** — summarize directly from your committed payload.
- **1-Call Approve + Render Baseline + Gate B Complete (Step 07A → 09):**
  `node "<skill>/scripts/update-requirements.mjs" --state-dir docs/homepage --approve --render-doc --mark-passed`
  *(Confirms `PROPOSED` items without revision drift, marks `APPROVED`, renders `MVR_BASELINE`, validates Gate B, sets `PASSED` and `next_available_phase = "02"` in 1 call.)*
- **Standalone Init / Validate (only when needed):**
  - `node "<skill>/scripts/update-requirements.mjs" --init --state-dir docs/homepage` (`--force` to overwrite after user confirmation)
  - `node "<skill>/scripts/validate-requirements.mjs" --state-dir docs/homepage --mode mvr|final` (`--mark-passed` with `--mode final`)

---

## 4. Execution Workflow

### Step 01 — Initialize & Route

Inspect `docs/homepage/` state without modifying it. Priority: **1. Explicit command → 2. `pending_action` → 3. `phase_status`**. Never bump `interview_round` during routing/resume.

- **01.1 Commands:**
  - `/status`: Report phase status, revision, `pending_action`, and blockers without modifying state. STOP.
  - `/specify`: Run `--init` if absent; else continue routing.
  - `/resume`: Restore state and route; if absent, report no session exists and STOP.
  - `/revise`: If absent, report nothing to revise and STOP. Else load `change-management.md`, apply deltas (clarify first if ambiguous), preserve unaffected items, reconcile questions/approval, set `phase_status = IN_PROGRESS`, persist → **Step 03**.
- **01.2 Init / Restore:** Initialize only on new sessions (confirm before overwriting existing project state). Recover corrupted metadata only from verified artifacts; never silently reset requirements or counters.
- **01.3 Pending Action Routing:**
  - `ANSWER_QUESTIONS` / `RESOLVE_BLOCKERS`: With relevant new input → **Step 06**; without → report pending items, keep `WAITING_USER`, STOP.
  - `REVIEW_REQUIREMENTS`: With relevant new input → **Step 07 (Case C)**; without → report pending approval, keep `WAITING_USER`, STOP.
  - `null`: Route by `phase_status` (reject unknown `pending_action` as error).
- **01.4 Phase Status Routing:**
  - `PENDING`: `--init` → **Step 02** | `IN_PROGRESS`: **Step 02** | `NEEDS_REVIEW`: **Step 03**
  - `WAITING_USER`: Recover missing `pending_action` from verified state or report error and STOP.
  - `PASSED`: Route new changes via `change-management.md`; else report approved baseline and STOP.
  - `BLOCKED`: Resume affected step if resolved; else report blocker and STOP.
  - `SKIPPED`: Revalidate via `--mode final`; never bypass an invalid baseline.

### Step 02 — Extract Requirements

Load `requirement-matrix.md`. Map user input and relevant workspace evidence to `R01`–`R12`, distinguishing user facts, project evidence, proposals, assumptions, and delegations.
- **Compact Payload Rule:** Patch only requirements with new evidence, scheduled deferrals, or required MVR milestones (`R01, R03, R04, R06, R09, R12`); omit untouched `MISSING` items and empty/null fields. Keep agent-written prose concise (1 short phrase/sentence per field), **while preserving all exact user-provided specifications** (colors, fonts, CTA text, deadlines, asset/perf limits, URLs).
- **Downstream Handoff & R12:** Whenever any `Rxx` postpones details to a later phase (e.g., `R02/R06` palette/styleframes → Phase `02`, `R05/R07` storyboard → Phase `03`, `R08` timelines → Phase `07`), record its `deferred` object or `deferred_decisions` entry (`{requirement_id, detail, reason, resolution_deadline, affected_phases}`); format `R12.value` as an array of 3–5 checkable criteria.
- Load `change-management.md` if existing confirmed/approved values change.
- If MVR can be evaluated/resolved directly (no interview needed), run `--ensure-init --payload-stdin --auto-review-mvr --render-doc` in one call → **Step 07** (or **Step 04/05** if `mvr_ready: false`).

### Step 03 — Evaluate Requirements

Evaluate readiness against `requirement-matrix.md` (and `--mode mvr` when checking MVR). `R06` and `R09` require `INITIAL` maturity before Phase 02, not full production specs. If MVR is satisfied → **Step 07**; else → **Step 04**.

### Step 04 — Resolve Requirements

Choose per unresolved item (preferring extraction and recommendation over questions):
- `EXTRACT` (from existing evidence) | `RECOMMEND` (`PROPOSED`, or `DELEGATED` if authorized) | `ASSUME` (reversible matrix fallback) | `DEFER` (with `resolution_deadline` & `affected_phases`) | `OFFER_OPTIONS` / `ASK` (prepare for Step 05) | `BLOCK` (record `OPEN` blocker).
- Never fabricate facts, bypass hard constraints, or treat unaccepted proposals as resolving `R01` blockers.
- Apply non-interactive updates first. If user input is required → **Step 05**; else if state changed → **Step 03**; else persist `RESOLVE_BLOCKERS` + `WAITING_USER` with `--render-doc` (`DRAFT`), report blockers, and **STOP**.

### Step 05 — Conduct Interview

Load `interview-rules.md`.
- **If `interview_round < max_rounds`:** First persist `pending_questions` (with `based_on_revision`), `"increment_round": true`, `"pending_action": "ANSWER_QUESTIONS"`, `"phase_status": "WAITING_USER"`. Then present options via **`ask_question`** (when available, without repeating options in chat; on response proceed directly to **Step 06**) — or clean Markdown bullets and **STOP** if `ask_question` is unavailable. (Never enter Step 06 without user input.)
- **If budget exhausted:** Apply permitted fallbacks and re-check MVR. If blockers remain, persist `RESOLVE_BLOCKERS` + `WAITING_USER` with `--render-doc` (`DRAFT`), report blockers, and **STOP**; else → **Step 07**.

### Step 06 — Process User Response

Load `interview-rules.md`. Match replies to `pending_questions`, update affected `Rxx` items (using `change-management.md` if baseline content changes), re-evaluate blockers, and pass `remove_question_ids` for answered/invalidated questions.
- **Unanswered valid questions remain:** Keep `ANSWER_QUESTIONS` + `WAITING_USER` (do **not** increment `interview_round`), persist, present remaining questions, **STOP**.
- **All resolved:** Clear `pending_action = null`, set `phase_status = "IN_PROGRESS"`, persist → **Step 03**.

### Step 07 — Review Requirements

If `--auto-review-mvr` did not already confirm `mvr_ready: true`, run `validate-requirements.mjs --mode mvr`.
- **Gate A fails:** Persist `RESOLVE_BLOCKERS` (or `ANSWER_QUESTIONS`) + `WAITING_USER` with `--render-doc` (`DRAFT`), report blockers, **STOP**.
- **Gate A passes:** Present a concise review summary directly from committed state (**do not re-read `REQUIREMENTS.md`**; keep reply ≤ 10 bullet lines covering confirmed MVR, `PROPOSED`/`DELEGATED`/`ASSUMED` items, deferrals/deadlines, and `docs/homepage/REQUIREMENTS.md`).
  - **Case A (Authorized for current `revision`):** Run `node "<skill>/scripts/update-requirements.mjs" --state-dir docs/homepage --approve --render-doc --mark-passed` → report completion (**Step 09**).
  - **Case B (Approval needed):** If not already transitioned by `--auto-review-mvr`, persist `review = {status: "PENDING_APPROVAL", reviewed_revision: <revision>}`, `pending_action = "REVIEW_REQUIREMENTS"`, `phase_status = "WAITING_USER"` with `--render-doc`. Present the concise summary, ask approval, **STOP**.
  - **Case C (Review reply):**
    - *Approves current `reviewed_revision == revision`:* Execute **Case A** (if `reviewed_revision != revision`, reject stale approval and re-run **Case B**).
    - *Changes/rejects items:* Apply `change-management.md`, invalidate approval, clear review action, persist → **Step 03**.
    - *Ambiguous:* Keep `REVIEW_REQUIREMENTS` + `WAITING_USER`, ask 1 focused clarification, **STOP** (never treat silence as approval).

### Step 08 — Generate Requirement Document

Handled deterministically by `--render-doc` (already executed in Step 07). Never re-read `REQUIREMENTS.md` just to summarize it.

### Step 09 — Final Validation

Handled atomically by `--approve --render-doc --mark-passed` (or `validate-requirements.mjs --mode final --mark-passed`).
- **`valid: true` / `gate_b_valid: true`:** Report completion in ≤ 5 concise bullets (`PASSED`, revision, artifact paths, key assumptions/deferrals, next phase `02`) and **STOP**.
- **`valid: false` (missing/stale user approval or facts):** Set `REVIEW_REQUIREMENTS` or `RESOLVE_BLOCKERS` + `WAITING_USER`, persist, report needed input, **STOP**.
- **`valid: false` (technical/schema error):** Set `phase_status = "BLOCKED"`, record blocker, report exact errors, **STOP**.

## 5. Execution Invariants

Persist complete state before any user prompt or `STOP`. Never continue from `WAITING_USER` without relevant new input, auto-restart interviews, discard confirmed requirements, claim completion on failed validation, or execute Phase 02 without authorization and an implemented Phase 02 workflow.
