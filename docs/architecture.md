# Architecture — Cinematic Homepage Studio (V4)

## 1. Architectural Pattern: Thin Router + Phase Workflows + Deterministic CLIs

The skill uses **Progressive Disclosure** and **State-Driven Execution** across 8 phases (`01`–`08`), currently implemented through **Phase 02**:

```text
SKILL.md (~957 tokens)          <- Global command router & invariants (all 8 phases)
 ├── workflows/phase-01-specify.md <- Phase 01 steps + CLI schema
 ├── workflows/phase-02-design.md  <- Phase 02 steps + CLI schema
 ├── references/
 │   ├── specify/                  <- requirement-matrix.md, interview-rules.md
 │   ├── design/                   <- design-matrix.md, art-and-tokens.md, layouts-and-previews.md, design-proposal-rules.md
 │   └── shared/                   <- change-management.md (Phase 01–08 delta & impact rules)
 ├── templates/                    <- Boilerplate JSON/Markdown consumed by CLI scripts
 ├── checklists/                   <- Gate criteria (loaded only on debug/manual fallback)
 └── scripts/                      <- Deterministic Node.js (.mjs) & Python (.py) CLIs
```

## 2. Single Source of Truth & Artifact Ownership

Project artifacts live exclusively under `<project>/docs/homepage/` (never inside the reusable skill directory):

| Artifact | Canonical Owner Of | Mutated By |
| :--- | :--- | :--- |
| `workflow-state.json` | Active phase, phase statuses (`01`–`08`), `requirements_revision`, `design_revision`, `approval_revision`, `published_revision`, `design_decisions` (`D01–D08`), `design_interaction`, `deferred_design_details`, `design_change_history` | `update-requirements.*`, `update-design.mjs` |
| `interview-state.json` | Phase 01 `R01–R12` records, `interview_round`, `budget`, `pending_questions`, `deferred_decisions`, `blockers`, `review` | `update-requirements.*`, `validate-requirements.*` |
| `change-history.jsonl` | Append-only Phase 01 revision & approval audit log (excluded from runtime state reads) | `update-requirements.*` |
| `REQUIREMENTS.md` | Rendered human-readable Phase 01 snapshot (`DRAFT` or `MVR_BASELINE`) | `update-requirements.* --render-doc` |
| `design-tokens.json` | Canonical `D03` (`colors` + `contrast_pairs`), `D04` (`typography`), `D05` (`layout`) | `update-design.mjs` |
| `ART-DIRECTION.md` | Canonical `D01`, `D02`, `D06`, `D08` rationale, assumptions/delegations/deferrals/blockers tables, change history | `update-design.mjs` |
| `wireframes/desktop.svg`, `mobile.svg` | `D07` responsive layouts with machine-readable `<g id="SEC-...">` groups | Agent + `validate-design.mjs` |
| `styleframes/hero.*`, `key-section.*` | `D08` static visual previews (`.webp` preferred; `.png`/`.jpg` allowed) | Agent + `validate-design.mjs` |

## 3. State Lifecycle & Dependency Integrity

- **Phase 01 (`R01`–`R12`):** MVR gate requires `R01, R03, R04, R06, R09, R12` at `INITIAL` or `COMPLETE` with zero `OPEN` blockers. Explicit approval of the active revision promotes `PROPOSED` → `CONFIRMED` without revision drift and transitions `phase_status = "PASSED"`.
- **Phase 02 (`D01`–`D08`):** DAG dependencies (`D01` → `D02` → `D03–D06` → `D07` → `D08`) track `dependency_revisions`. Any material change via `update-design.mjs` bumps `design_revision`, invalidates `approval_revision`, preserves `published_revision`, marks affected downstream decisions `validation_stale`/`review_required`, and invalidates affected downstream phases (`03`–`08`) as `NEEDS_REVIEW`.
- **Cross-Phase Sync:** Business scope or CTA changes (`R04`, `R05`) route back through Phase 01 first, then synchronize into Phase 02 via `sync_requirements: true`.
