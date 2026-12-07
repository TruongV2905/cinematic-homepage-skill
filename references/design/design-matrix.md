# Design Matrix (D01–D08)

## 1. Hard Rules & Ownership
- Use as an adaptive decision guide (never a mechanical D01–D08 questionnaire). Preserve confirmed requirements (`R01–R12`) and hard constraints; never fabricate brand facts, claims, asset availability, or usage rights.
- All `D01–D08` parent decisions are `REQUIRED` and must reach `COMPLETE` (`CLEAR`, `CONFIRMED`, or `DELEGATED`) before Phase 03. Never defer an entire parent D-ID beyond Phase 02; defer only non-blocking sub-details (`blocks_phase_03: false`) with `parent_id`, `reason`, `resolution_deadline`, and fallback.
- **Single Source of Truth:** `workflow-state.json#/design_decisions` owns status, maturity, source, revision, `depends_on`, `dependency_revisions`, and `value_ref` (never duplicate artifact bodies in state). `PROPOSED`, `ASSUMED`, and single-item delegation never count as final baseline approval.
- Reuse authoritative status/maturity definitions from `references/specify/requirement-matrix.md` Section 4.

## 2. Overview Matrix (Priority: D01 → D02 → D03–D06 → D07 → D08)

| ID | Category | R-Sources | `depends_on` | Affected | Canonical `value_ref` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `D01` | Brand Direction | R01–R04, R11 | `[]` | 02–08 | `ART-DIRECTION.md#d01-brand-direction` |
| `D02` | Visual Concept | R02, R06, R07, R11 | `["D01"]` | 02–08 | `ART-DIRECTION.md#d02-visual-concept` |
| `D03` | Color System | R02, R06, R11, R12 | `["D01","D02"]` | 02–08 | `design-tokens.json#/colors` |
| `D04` | Typography | R02, R03, R06, R10–R12 | `["D01","D02"]` | 02–08 | `design-tokens.json#/typography` |
| `D05` | Layout System | R04, R05, R10–R12 | `["D02"]` | 02, 03, 06–08 | `design-tokens.json#/layout` |
| `D06` | Visual Asset Direction | R06, R08–R11 | `["D02"]` | 02–08 | `ART-DIRECTION.md#d06-visual-asset-direction` |
| `D07` | Wireframe | R04, R05, R07, R08, R12 | `["D04","D05","D06"]` | 02–08 | `["wireframes/desktop.svg","wireframes/mobile.svg"]` |
| `D08` | Styleframe & Motion | R06, R08, R09, R11, R12 | `["D02","D03","D04","D05","D06","D07"]` | 02–08 | `["styleframes/hero.webp","styleframes/key-section.webp","ART-DIRECTION.md#d08-motion-direction"]` |

## 3. Completion Gate Summary
- Readiness requires `D01–D08` at `COMPLETE`, `dependency_revisions` matching each dependency's current `revision`, verified SVG wireframes & decoded styleframes, matching `requirements_revision`, zero `OPEN` blockers, zero `AMBIGUOUS`/`CONFLICTING` items, and valid delegation/deferred metadata.
- Readiness unlocks user review (Step 07), **not** Phase 03; explicit user approval of `design_revision` and passing `validate-design.mjs` are mandatory before `PASSED`.
