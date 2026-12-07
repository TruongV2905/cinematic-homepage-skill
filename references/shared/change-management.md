# Change Management

## 1. Principles & Classification

Accept requirement updates at any phase as **deltas** (never full workflow resets). Preserve unaffected requirements and artifacts, never silently overwrite confirmed decisions, and never reuse approval from an older revision.

Classify every user change by semantic impact (whether via `/revise` or natural language):

| Type | Semantic Condition | Bumps `revision`? |
| :--- | :--- | :--- |
| `NO_CHANGE` | Repeated info, status query, or formatting-only | No |
| `CLARIFICATION` | Explains existing requirement without altering baseline meaning | No |
| `ENRICHMENT` | Adds compatible new requirement facts (e.g., supplying logo) | Yes |
| `REFINEMENT` | Sharpens an existing direction (e.g., choosing specific palette) | Yes |
| `MATERIAL_CHANGE` | Replaces or invalidates a prior decision (e.g., 3D → minimalist) | Yes |
| `CONFLICT` | Contradicts existing requirements/constraints with unclear intent | Hold & clarify first |

If intent is ambiguous or `CONFLICT` arises, preserve confirmed values, register `RESOLVE_BLOCKERS` or `ANSWER_QUESTIONS` (`WAITING_USER`), ask a focused clarification, and **STOP**.

## 2. Delta Update, Revision & Approval Invalidation

Apply validated deltas via `scripts/update-requirements.mjs` (or `.py`):
1. Patch only affected `R01`–`R12` records (`value`, `source`, `status`, `maturity`, `constraints`, `assumptions`, `deferred`).
2. `update-requirements` automatically increments `revision` once per material update batch, appends previous/new values to `docs/homepage/change-history.jsonl`, and invalidates prior `APPROVED` status (`review.status = "NEEDS_REVIEW"`, `approved_revision = null`).
3. Do **not** advance `published_revision` until `--render-doc` regenerates `REQUIREMENTS.md`.
4. Promoting `PROPOSED` → `CONFIRMED` during final review approval (`--approve`) uses `change_type = "APPROVAL"` and does not cause revision drift.

## 3. Pending Question Reconciliation

Reconcile only affected `pending_questions` (never wipe all questions merely because `revision` incremented):
- **Answered or unnecessary:** Remove via `remove_question_ids`.
- **Options invalidated by new facts:** Remove stale question and regenerate if still needed.
- **Still valid:** Preserve existing `question_id`, options, and `interview_round` budget counters.
- **Stale review:** Clear obsolete `REVIEW_REQUIREMENTS` action whenever `revision != reviewed_revision`.

## 4. Downstream Impact & Phase State Reconciliation

Treat `Affected Phases` in `requirement-matrix.md` as candidates; propagate impact only where actual artifact/decision dependencies exist:
- `NONE` (no dependency) → Preserve state.
- `LOW` (local/metadata tweak) → Patch & validate affected artifact.
- `MEDIUM` (alters reviewed direction) → Mark affected phase `NEEDS_REVIEW`.
- `HIGH` (incompatible with existing output) → Rework affected scope from earliest affected phase.

| Current Phase State | Change Impact | Resulting Action |
| :--- | :--- | :--- |
| `PENDING` | Any | Update inputs; keep `PENDING` |
| `IN_PROGRESS` | `NONE` / `LOW` | Continue with updated state |
| `IN_PROGRESS` | `MEDIUM` / `HIGH` | Re-evaluate affected steps (`Step 03` in Phase 01) |
| `WAITING_USER` | Any | Reconcile `pending_action`; resume only with relevant input |
| `PASSED` | `NONE` | Keep `PASSED` |
| `PASSED` | `LOW` | Patch `--render-doc` and revalidate |
| `PASSED` | `MEDIUM` / `HIGH` | Set `NEEDS_REVIEW`; re-approve and revalidate before `PASSED` |
| `BLOCKED` | Resolved / Unresolved | Resume affected step if resolved; else keep `BLOCKED` |

Expected downstream refinement (`INITIAL` → `COMPLETE` in its scheduled phase) does not reopen Phase 01 unless it violates approved constraints or baseline decisions.

## 5. User-Facing Change Summary

Report concisely: changed `Rxx` IDs (old → new), affected phases/artifacts, whether re-approval is required, and any remaining user decisions. Never reprint the full requirement document unless requested.
