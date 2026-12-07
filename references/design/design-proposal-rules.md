# Design Proposal Rules

## 1. Core Principles

- **Designer, Not Questionnaire:** Reuse confirmed requirements and existing design decisions. Analyze and recommend before asking; never process `D01`–`D08` as a mechanical questionnaire.
- **Proposal First:** Provide one justified recommendation; offer alternatives only for meaningful visual or functional trade-offs. Group compatible decisions to reduce interaction rounds.
- **Strict Guards:** Preserve hard constraints; never fabricate brand facts, asset rights, or production capabilities. Never treat proposals, assumptions, delegation, or silence as final revision approval.
- **Language & IDs:** Communicate in the user's language while preserving canonical IDs and enums. Follow `references/design/design-matrix.md` for decision scope, dependencies, maturity, and deferral.

## 2. Proposal Budget & Loop Prevention

Store Phase 02 interaction metadata under `design_interaction` in `workflow-state.json`:

- **Round Limits:** `target_rounds = 3`, `max_rounds = 4`, `max_questions_per_round = 3` (prefer 1–2 high-impact decisions).
- **Issue Retry:** `max_retries_per_issue = 1`, tracked in `budget.issue_attempts[did]`. If unresolved after clarification, use an authorized fallback or register an `OPEN` blocker. Never defer an entire required D-ID beyond Phase 02.
- **Counter Integrity:** Increment `proposal_round` only when issuing a new clarification or selection batch. Never increment during `/status`, `/resume`, preview review without new questions, or re-presenting pending questions.
- **Budget Exhaustion:** Persist the current draft, unresolved decisions, and blockers; set `WAITING_USER`. Continue only upon new user input. Final baseline approval is mandatory and is not skipped when the proposal budget is exhausted.

## 3. Proposal & Question Formatting

Prioritize: **1. Blockers/conflicts → 2. Unresolved upstream dependencies → 3. High-impact design preferences**. Skip clarification when decisions can be resolved within valid delegation.

- **Proposal Content:** D-ID, recommendation, concise rationale linked to relevant R/D IDs, and material trade-offs. Show 2–3 tailored options only when alternatives are useful.
- **Types:** `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `CONFIRMATION`, `OPEN_TEXT`. Use visual previews when they materially improve the decision; avoid generating costly previews for unselected concepts.
- **Delegation:** Offer delegation only within permitted design scope. Never use delegation to override hard requirements, invent facts, or approve the final baseline.
- **Interactive UI First:** If `ask_question` is available, persist `pending_questions`, then call it without repeating options in chat. Put `(Recommended)` first; include `Delegate to agent (use recommended)` when delegable. Rely on the UI's custom-input option only when supported.
- **Text Fallback:** Use Markdown bullets, not fenced text:
  - **Q<ID> — <Decision> (<Dxx>):** `A.` <Recommendation> _(1-line rationale)_ | `B.` <Alternative> — reply A/B, custom details, or delegate.

## 4. Feedback Matching & Reconciliation

- **Accept:** Match by question ID, option, or semantic topic; confirm only the selected decision, not the entire design revision.
- **Modify / Reject:** Extract affected D-IDs and intent; update or propose alternatives only for affected decisions. Route confirmed requirement changes through Phase 01.
- **Delegate:** Set `DELEGATED`, record `delegated_scope` and rationale, then materialize and validate the selected value in its canonical artifact.
- **Defer:** Allow only non-blocking details under resolved parent decisions; record deferral metadata according to `references/design/design-matrix.md`. Register an `OPEN` blocker if mandatory resolution is prevented.
- **Partial Replies:** Remove answered or obviated questions; retain valid unanswered questions without incrementing `proposal_round`.
- **Stale Options:** Invalidate questions when their R/D dependencies change; regenerate only if unresolved and within budget.
- **Delta Processing:** Preserve unaffected decisions and artifacts; follow revision handling in `workflows/phase-02-design.md`.

## 5. Review & Approval Boundary

- Present the current design revision, changed decisions, relevant previews, assumptions, deferred details, and blockers.
- Distinguish concept approval, individual decision approval, delegation, and final baseline approval.
- Record explicit final approval against the current revision. Material changes invalidate that approval; re-review only the affected scope.
- Follow `checklists/phase-02-gate.md` before marking Phase 02 `PASSED`.
