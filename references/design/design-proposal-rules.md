# Design Proposal & Interaction Rules

## 1. Core Principles & Budget (`workflow-state.json#/design_interaction`)
- **Designer, Not Questionnaire:** Analyze requirements and propose 1 justified direction first; offer 2–3 alternatives only for meaningful visual/functional trade-offs. Group compatible decisions to minimize rounds.
- **Guards:** Preserve hard constraints; never fabricate brand facts or rights; never treat proposals, assumptions, delegation, or silence as final baseline approval.
- **Limits:** `target_rounds = 3`, `max_rounds = 4`, `max_questions_per_round = 3`, `max_retries_per_issue = 1` (`budget.issue_attempts[did]`). Increment `proposal_round` **only** when issuing a new clarification/selection batch (never on `/status`, `/resume`, or re-presenting unanswered questions). If budget is exhausted, apply authorized fallback or record an `OPEN` blocker and `WAITING_USER`.

## 2. Question Formatting & Interactive UI
Prioritize: **1. Blockers/conflicts → 2. Upstream dependencies → 3. High-impact preferences**. Skip questioning when decisions are validly delegated.
- **Interactive UI First (`ask_question`):** Persist `pending_questions` first, then call `ask_question` without repeating options in chat. Put `(Recommended)` first; add `"Delegate to agent (use recommended)"` when delegable; UI supplies custom input (`Other`).
- **Text Fallback (only if `ask_question` is unavailable):** Markdown bullets (never ```` ```text ```` blocks):
  - **Q\<ID\> — \<Decision\> (\<Dxx\>):** `A.` \<Recommendation\> *(1-line rationale)* | `B.` \<Alternative\> — reply A/B, custom details, or delegate.

## 3. Feedback Matching & Delta Reconciliation
- **Accept:** Confirm selected decision only (`CONFIRMED` with `source: "user"`), never auto-approve the whole baseline.
- **Modify / Reject:** Update only affected D-IDs via `update-design.mjs`; route confirmed requirement changes through Phase 01 first.
- **Delegate:** Set `DELEGATED` with `delegated_scope` + `rationale`, then materialize and validate the chosen value in its canonical artifact.
- **Defer:** Allowed only for non-blocking sub-details (`blocks_phase_03: false`) under a `COMPLETE` parent D-ID.
- **Partial Replies & Stale Options:** Remove answered `question_id`s (`remove_question_ids`); keep unanswered valid questions without incrementing `proposal_round`. Invalidate questions whose R/D dependencies changed and regenerate only if unresolved within budget.
