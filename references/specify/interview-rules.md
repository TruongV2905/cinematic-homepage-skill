# Interview Rules

## 1. Core Principles

- **Consultant, Not Questionnaire:** Extract from input/workspace first, recommend when context suffices, and never step through `R01`–`R12` mechanically.
- **Strict Guards:** Never fabricate business facts, metrics, asset rights, or constraints; never treat proposals, assumptions, or silence as approval; never repeat resolved questions or ask for downstream production details prematurely.
- **Language & IDs:** Communicate in the user's language while preserving canonical IDs (`R01`–`R12`, `Q01`, enums). See `requirement-matrix.md` (Section 4) for authoritative `status` and `maturity` rules.

## 2. Interview Budget & Loop Prevention

Enforce counters stored in `interview-state.json` (`interview_round` and `budget`):
- **Round Limits:** `target_rounds = 3`, `max_rounds = 4`, `max_questions_per_round = 3` (prefer 1–2 high-impact questions per round).
- **Issue Retry Limit:** `max_retries_per_issue = 1` (tracked in `budget.issue_attempts[rid]`). If an item remains unclear after 1 follow-up clarification, apply a permitted reversible fallback (`PROPOSED`, `ASSUMED`, or `DEFERRED` with deadline) or register an `OPEN` blocker if non-assumable (e.g., `R01` core product or hard conflict).
- **Counter Integrity:** Increment `interview_round` only when issuing a **new** question batch in Step 05. Never increment during routing, `/status`, `/resume`, or when re-presenting unanswered pending questions.

## 3. Question & Option Formatting

Prioritize: **1. Open blockers/conflicts → 2. Phase 01 MVR milestones (`R01, R04, R03, R06, R09`) → 3. High-impact preferences**. Skip questioning altogether if MVR can be reached via extraction and proposals.

- **Types:** `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `CONFIRMATION`, `OPEN_TEXT` (use `OPEN_TEXT` for business facts; offer 2–3 tailored options with 1 justified recommendation for directional choices).
- **Delegation:** Offer delegation only on delegable categories (never on `R01` core product identity or explicit hard constraints).

- **Interactive UI First (`ask_question`):** Whenever the harness provides an interactive question tool (`ask_question`), **call `ask_question`** after persisting `pending_questions` instead of printing plain text/code blocks (do not repeat the options in chat). Put the recommended choice first prefixed with `(Recommended)` (plus a `"Delegate to agent (use recommended)"` option when delegable; the UI automatically adds `"Other"` for custom input).
- **Text Fallback (only if `ask_question` is unavailable or pure `OPEN_TEXT`):** Use clean Markdown bullets — never wrap questions inside ```` ```text ```` code fences:
  - **Q\<ID\> — \<Decision\> (\<Rxx\>):** `A.` \<Option\> *(Recommended: 1-line rationale)* | `B.` \<Alternative\> | `C.` \<Alternative\> — reply `A/B/C`, custom details, or delegate.

## 4. Answer Matching & Reconciliation (Step 06)

- Map free-form user replies to `pending_questions` by `question_id`, option letter, or semantic topic; also extract opportunistic facts covering other `R01`–`R12` items.
- **Partial Replies:** Remove answered/obviated `question_id`s (`remove_question_ids`), keep still-valid unanswered questions without bumping `interview_round`.
- **Stale Options:** If new user facts invalidate a pending question's options, remove the stale question and regenerate options only if the decision remains unresolved and within budget.
- **Delegation Replies:** When the user delegates ("up to you" / "bạn tự chọn"), set `status = "DELEGATED"`, select the recommended reversible direction as `value`, and record `delegated_scope` + `rationale`.
