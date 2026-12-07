# Phase 01 Completion & MVR Gate

Authoritative rules enforced by `scripts/validate-requirements.mjs` (or `.py`) (`--mode mvr` for Step 07 Gate A; `--mode final --mark-passed` for Step 09 Gate B). Load this file manually only when CLI validation fails with semantic ambiguity or CLI execution is unavailable.

## 1. Gate A — MVR Readiness (Before Review at Step 07)

- [ ] **R01 (Project Overview):** `status` in `{CLEAR, CONFIRMED, DELEGATED}`, `maturity` in `{INITIAL, COMPLETE}`, non-empty core product/scope.
- [ ] **R03 (Target Audience):** `status` in `{CLEAR, CONFIRMED, PROPOSED, DELEGATED}`, `maturity` in `{INITIAL, COMPLETE}`, primary audience identified.
- [ ] **R04 (Business Objectives):** `status` in `{CLEAR, CONFIRMED, PROPOSED, DELEGATED}`, `maturity` in `{INITIAL, COMPLETE}`, primary objective & CTA defined.
- [ ] **R06 (Visual Direction):** `status` in `{CLEAR, CONFIRMED, PROPOSED, ASSUMED, DELEGATED}`, `maturity` in `{INITIAL, COMPLETE}`.
- [ ] **R09 (Asset Availability):** `status` in `{CLEAR, CONFIRMED, PROPOSED, ASSUMED, DELEGATED}`, `maturity` in `{INITIAL, COMPLETE}`, inventory or fallback strategy recorded.
- [ ] **R12 (Acceptance Criteria):** `status` in `{CLEAR, CONFIRMED, PROPOSED, ASSUMED, DELEGATED}`, `maturity` in `{INITIAL, COMPLETE}`, preliminary criteria recorded.
- [ ] **Zero Open Blockers / Conflicts:** No `OPEN` entries in `blockers`; zero requirements in `AMBIGUOUS` or `CONFLICTING`; explicit `R11` hard constraints preserved.
- [ ] **Valid Deferrals & Delegations:** Every `DEFERRED` item has `resolution_deadline` (and `affected_phases`); every `DELEGATED` item has `delegated_scope`.

## 2. Gate B — Final Completion (Before `PASSED` at Step 09)

All Gate A conditions **plus**:
- [ ] **Artifacts Present & Synced:** `interview-state.json`, `workflow-state.json`, and `REQUIREMENTS.md` exist under `docs/homepage/` with matching `phase_status`.
- [ ] **Clean Queue & Confirmed Proposals:** `pending_questions` is `[]`, `pending_action` is `null` on completion, and zero requirements remain `PROPOSED` (all confirmed via `--approve`).
- [ ] **Revision & Baseline Integrity:** `review.status == "APPROVED"`, `revision == published_revision == review.approved_revision`, and `REQUIREMENTS.md` header shows `Document Status: MVR_BASELINE` at `Revision: <revision>`.

## 3. Failure Routing

| Failure Type | Required Action |
| :--- | :--- |
| Gate A missing/conflicting user facts | Run `update-requirements.mjs --render-doc` (`DRAFT`), set `pending_action = "RESOLVE_BLOCKERS"` (or `"ANSWER_QUESTIONS"`), `phase_status = "WAITING_USER"`, report blockers, **STOP**. |
| Gate B missing or stale user approval | Route to Step 07 Case B (`pending_action = "REVIEW_REQUIREMENTS"`, `phase_status = "WAITING_USER"`), request approval, **STOP**. |
| Technical/artifact schema mismatch | Set `phase_status = "BLOCKED"`, record blocker, report exact error, **STOP**. |
