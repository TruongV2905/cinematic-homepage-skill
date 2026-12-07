# Phase 02 — Art Direction

## 1. Objective

Transform confirmed requirements into an implementable visual direction and design system through an Agent-led proposal and refinement workflow.

Exclude production assets, detailed storyboards, frontend implementation, and animation timelines.

## 2. Entry Conditions

- Phase 01 is `PASSED`.
- `REQUIREMENTS.md` and `workflow-state.json` exist.
- The approved requirements baseline matches the current requirements revision.
- No unresolved requirement blocks Art Direction.

Resolve entry blockers before proceeding.

## 3. Context Loading

All skill resource paths are relative to the skill root. All project artifact paths are relative to `docs/homepage/`.

Load the current requirements baseline, workflow state, and relevant existing artifacts. Reuse valid decisions and process only new instructions, unresolved decisions, or affected artifacts.

Do not repeat the Phase 01 interview or load unrelated references.

## 4. Reference Loading

Load each reference only when its operation is required.

| Operation                        | Resource                                   |
| :------------------------------- | :----------------------------------------- |
| Identify design decisions        | references/design/design-matrix.md         |
| Propose and resolve decisions    | references/design/design-proposal-rules.md |
| Analyze brand and audience       | references/design/brand-analysis.md        |
| Establish visual concept         | references/design/visual-direction.md      |
| Build design system              | references/design/design-system.md         |
| Establish visual asset direction | references/design/asset-direction.md       |
| Create responsive layouts        | references/design/wireframe-rules.md       |
| Create visual previews           | references/design/styleframe-rules.md      |

Reuse references already available in context. Never load downstream production or implementation skills prematurely.

## 5. Workflow

### Step 01 — Initialize

- Validate entry conditions and requirements revision.
- On first entry, extend the existing workflow state. Set `active_phase = "02"`, create `phases["02"]`, copy the approved and published Phase 01 revision to `requirements_revision`, and initialize `design_revision = 0`, `approval_revision = null`, `published_revision = null`. Preserve Phase 01 data. On resume, reuse these fields and reconcile any changed requirements before applying a design delta.
- Initialize each D-ID with its matrix dependencies in `depends_on`, canonical `value_ref`, revision 0, status `MISSING` and maturity `NONE`. Record actual dependency revisions in `dependency_revisions` when reviewing the resulting artifact. Initialize interaction counters using the proposal rules.
- Identify missing, stale, and affected decisions.
- Set phase status to `IN_PROGRESS`.

### Step 02 — Analyze & Propose

- Resolve `D01` using `references/design/brand-analysis.md`.
- Develop `D02` using `references/design/visual-direction.md`.
- Recommend a justified visual direction; reuse valid existing concepts.
- Follow the design matrix and proposal rules.

### Step 03 — Resolve Decisions

Process feedback as `Accept`, `Modify`, `Reject`, `Delegate`, or `Defer` according to `references/design/design-proposal-rules.md`.

Apply the interaction budget and resolve dependencies before dependent operations. Never defer an entire required D-ID beyond Phase 02.

Repeat only for unresolved or affected decisions; apply the same feedback rules throughout subsequent steps.

### Step 04 — Build Design System & Asset Direction

- Resolve `D03–D05` using `references/design/design-system.md`.
- Resolve `D06` using `references/design/asset-direction.md`.

Process independent decisions together when dependencies permit. Load only references required by unresolved or affected decisions.

### Step 05 — Create Wireframes

Resolve `D07` using `references/design/wireframe-rules.md`.

Produce responsive layouts with stable section IDs, required content coverage, CTA placement, and media fallbacks. Route content-scope changes through affected requirement IDs.

### Step 06 — Create Styleframes

Resolve `D08` using `references/design/styleframe-rules.md`.

Produce the required visual previews and high-level motion direction. Use permitted placeholders; do not generate final production assets.

### Step 07 — Review & Refine

- Check Art Direction readiness against the design matrix.
- Present the current revision, design summary, relevant previews, assumptions, and deferred details.
- Process feedback through revision handling; update only affected decisions and artifacts.
- Obtain explicit user approval of the current design revision.

Delegation of individual decisions is not final baseline approval.

### Step 08 — Publish & Validate

- Generate or update required artifacts using the designated templates.
- Execute `scripts/validate-design.mjs` for deterministic checks.
- Validate all remaining criteria against `checklists/phase-02-gate.md`.
- Verify artifact freshness, decision maturity, requirements revision, and approval revision.
- Synchronize the published baseline and workflow state only after successful validation.

Run `node <skill>/scripts/validate-design.mjs <project>/docs/homepage`. Exit 0 with `PASS_WITH_REVIEW` hands the revision to the manual gate. Inspect decoded previews and both rendered wireframes, then record findings against the checklist. After explicit approval and a complete gate, set `published_revision = design_revision`, synchronize document metadata, and record the result under `phases["02"]`.

Set `PASSED` only when the current revision satisfies the complete gate.

## 6. Artifact Contract

Store project artifacts under `docs/homepage/`.

| Artifact                     | Preferred Format | Responsibility                                 |
| :--------------------------- | :--------------- | :--------------------------------------------- |
| ART-DIRECTION.md             | Markdown         | Design direction and rationale                 |
| design-tokens.json           | JSON             | Canonical design values                        |
| wireframes/desktop.svg       | SVG              | Canonical section inventory and desktop layout |
| wireframes/mobile.svg        | SVG              | Responsive mobile layout                       |
| styleframes/hero.webp        | WebP             | Hero preview                                   |
| styleframes/key-section.webp | WebP             | Representative section preview                 |
| workflow-state.json          | JSON             | Workflow and decision metadata                 |

Apply format, identity, metadata, and validation contracts from the corresponding wireframe and styleframe references.

Allow alternative formats only when explicitly permitted by the relevant reference and supported by the validator. Record actual artifact paths and format exceptions.

Create reviewable drafts before requesting approval. Never claim missing, unsupported, or unverified artifacts are complete.

## 7. Templates & Gate

| Operation                   | Resource                              |
| :-------------------------- | :------------------------------------ |
| Art Direction document      | templates/art-direction.template.md   |
| Design token generation     | templates/design-tokens.template.json |
| Deterministic validation    | scripts/validate-design.mjs           |
| Phase completion validation | checklists/phase-02-gate.md           |

Load templates when generating outputs and the gate when validating completion. Execute scripts rather than loading their implementation into context unless debugging is required.

## 8. Single Source of Truth

Use canonical content mappings defined in `references/design/design-matrix.md`.

`workflow-state.json#/design_decisions` owns D01–D08 status, maturity, source, dependencies, value references, revisions, and delegated scopes.

`workflow-state.json#/design_interaction` owns proposal counters, budgets, and pending questions.

Track requirements, design, approval, and published revisions independently. Reference canonical artifacts instead of duplicating their content in state.

## 9. Revision Handling

For existing drafts, run `node <skill>/scripts/update-design.mjs --root <project> --patch <patch.json>` (add `--dry-run` to preview). Supply `expected_requirements_revision`, `expected_design_revision`, `source`, `reason`, `change`, and `affected_phases` (downstream IDs or an empty array). Include only the affected `token_operations` (e.g. `{"op":"replace","path":"#/colors/accent","value":"#334455"}`), `section_updates` (D-ID to Markdown body), `decision_updates`, or `section_changes`. Render the template metadata and history table before the first delta. After inspecting affected outputs, update dependency snapshots, resolve pending section changes, and clear each reviewed decision's `validation_stale` and `review_required` flags. Set `approval_revision` only on explicit final approval.

Support `/revise 02`, `/revise 02 <design-id>`, and `/revise 02 <design-id> <change>`.

1. Identify affected requirement IDs, design IDs, sections, and artifacts.
2. Route requirement changes through Phase 01; preserve confirmed hard constraints.
3. Evaluate actual dependency impact and update only affected decisions and artifacts.
4. Increment the design revision once per applied change set; invalidate approval of changed baseline content.
5. Mark affected downstream outputs as `NEEDS_REVIEW`; preserve unaffected work.
6. Revalidate affected outputs and obtain approval of the revised baseline before republishing.

Apply revisions regardless of the current phase. Preserve stable section IDs and record required migrations. Never reset the entire workflow or regenerate unaffected artifacts.

Keep the previous published baseline identifiable until its replacement passes validation.

## 10. Deferred Decision Policy

Follow the deferred policy in `references/design/design-matrix.md`.

All required D01–D08 parent decisions must reach `COMPLETE`. Only non-blocking implementation details may remain deferred with valid deadlines and dependency metadata.

Never use deferral to bypass required outputs, approval, blockers, or Phase 03 dependencies.

## 11. Termination

| Status         | Condition                                             |
| :------------- | :---------------------------------------------------- |
| `PASSED`       | Current revision approved and complete gate satisfied |
| `WAITING_USER` | Required user decision or approval missing            |
| `BLOCKED`      | Essential input or execution capability unavailable   |
| `NEEDS_REVIEW` | Previously published outputs invalidated by changes   |

When stopping before `PASSED`, persist available drafts, unresolved decisions, blockers, and the next action.

Never interpret silence as approval. Unlock Phase 03 only when Phase 02 is `PASSED`.
