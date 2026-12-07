# Design Matrix

## 1. Hard Rules & Priority Policies

Use this matrix as an adaptive decision guide, not a D01–D08 questionnaire. Reuse confirmed requirements and preserve explicit user constraints. Never fabricate brand facts, business claims, asset availability, or usage rights.

All D01–D08 parent decisions are `REQUIRED` at Phase 02 maturity. Individual properties may be `CONTEXTUAL` or `AGENT_PROPOSED`. Prefer recommendations and reversible defaults over unnecessary questions.

## 2. Overview Matrix

All parent decisions must reach `COMPLETE` before Phase 03. Affected phases are candidate dependencies, not automatic rollback targets. Artifact paths are relative to `docs/homepage/`.

| ID    | Category               | Requirement Sources     | Dependencies | Affected Phases | Canonical Content                                                                          |
| :---- | :--------------------- | :---------------------- | :----------- | :-------------- | :----------------------------------------------------------------------------------------- |
| `D01` | Brand Direction        | R01–R04, R11            | —            | 02–08           | ART-DIRECTION.md#d01-brand-direction                                                       |
| `D02` | Visual Concept         | R02, R06, R07, R11      | D01          | 02–08           | ART-DIRECTION.md#d02-visual-concept                                                        |
| `D03` | Color System           | R02, R06, R11, R12      | D01–D02      | 02–08           | design-tokens.json#/colors                                                                 |
| `D04` | Typography             | R02, R03, R06, R10–R12  | D01–D02      | 02–08           | design-tokens.json#/typography                                                             |
| `D05` | Layout System          | R04, R05, R10–R12       | D02          | 02, 03, 06–08   | design-tokens.json#/layout                                                                 |
| `D06` | Visual Asset Direction | R06, R08–R11            | D02          | 02–08           | ART-DIRECTION.md#d06-visual-asset-direction                                                |
| `D07` | Wireframe              | R04, R05, R07, R08, R12 | D04–D06      | 02–08           | wireframes/desktop.svg; wireframes/mobile.svg                                              |
| `D08` | Styleframe & Motion    | R06, R08, R09, R11, R12 | D02–D07      | 02–08           | styleframes/hero.webp; styleframes/key-section.webp; ART-DIRECTION.md#d08-motion-direction |

Requirement sources are relevant inputs, not mandatory questions. Resolve dependencies to the maturity required by the current operation; process independent decisions together where useful.

## 3. Design Definitions (Execution Priority: D01 → D02 → D03–D06 → D07 → D08)

- **D01 — Brand Direction** (`EXTRACT` / `RECOMMEND`)
  - _Define / Complete:_ Brand personality, audience perception, emotional objectives, communication direction, visual keywords, and rationale aligned with confirmed requirements.
  - _Fallback / Guard:_ Derive direction from product, audience, and objectives; never invent brand history or verified audience characteristics.
- **D02 — Visual Concept** (`RECOMMEND` / `OFFER_OPTIONS`)
  - _Define / Complete:_ One implementable aesthetic concept, visual language, atmosphere, reference direction, and rationale, confirmed or validly delegated.
  - _Fallback / Guard:_ Recommend one direction with alternatives only when useful; preserve visual constraints and avoid unauthorized design replication.
- **D03 — Color System** (`RECOMMEND`)
  - _Define / Complete:_ Semantic color tokens, primary/secondary/accent colors, background, surface, text, interaction states, and verified contrast.
  - _Fallback / Guard:_ Derive palette from D01–D02; preserve mandatory brand colors and readability.
- **D04 — Typography** (`RECOMMEND`)
  - _Define / Complete:_ Font families, fallbacks, hierarchy, sizes, weights, line heights, language support, and readable typography tokens.
  - _Fallback / Guard:_ Select compatible fonts; never assume unverified licenses or font availability.
- **D05 — Layout System** (`RECOMMEND`)
  - _Define / Complete:_ Container, grid, spacing, alignment, breakpoints, section spacing, and component styling rules sufficient for desktop/mobile layouts.
  - _Fallback / Guard:_ Use responsive defaults appropriate to content; preserve accessibility and CTA requirements.
- **D06 — Visual Asset Direction** (`EXTRACT` / `RECOMMEND` / `DEFER`)
  - _Define / Complete:_ Imagery, texture, material, lighting, media direction, and fallback policy sufficient for wireframes and storyboarding.
  - _Fallback / Defer:_ Reuse verified assets or labeled placeholders; defer production geometry, textures, and rendering to relevant Phase 04/05 operations. 3D/video are contextual.
- **D07 — Wireframe** (`RECOMMEND`)
  - _Define / Complete:_ Verified desktop/mobile wireframes with stable section IDs, ordering, hierarchy, navigation, CTA, and media placement.
  - _Fallback / Defer:_ Propose provisional content structure; defer non-blocking final copy to Phase 03. Never fabricate evidence or product claims.
- **D08 — Styleframe & Motion** (`RECOMMEND` / `DEFER`)
  - _Define / Complete:_ Verified Hero and key-section styleframes consistent with design tokens, high-level motion, visual continuity, and reduced-motion/media fallbacks.
  - _Fallback / Defer:_ Use labeled placeholders and lightweight motion; defer shots/camera to Phase 03 and detailed animation to Phase 07. Never assume heavy media without justification.

## 4. Status, Maturity & Ownership

Reuse authoritative status and maturity definitions from `references/specify/requirement-matrix.md` Section 4. `COMPLETE` means the decision satisfies its Phase 02 completion criteria, not downstream production.

`workflow-state.json#/design_decisions` owns decision status, maturity, source, revision, dependencies, and value references. Canonical artifacts own design values; use recorded paths for permitted format alternatives. Never duplicate full artifact content in state.

`PROPOSED` and `ASSUMED` do not imply approval. `DELEGATED` requires valid scope, an actual decision, documentation, and validation.

## 5. Deferred Policy & Readiness

Never defer an entire required D01–D08 parent decision beyond Phase 02. Defer only non-blocking details with parent ID, reason, dependencies/affected phases, explicit resolution deadline, and applicable fallback. Deferred details must not block Phase 03.

Readiness requires D01–D08 at `COMPLETE`, resolved dependencies, verified artifacts, matching requirements revision, zero `OPEN` blockers, zero unresolved `AMBIGUOUS`/`CONFLICTING` items, preserved hard constraints, and valid delegation/deferred metadata.

Readiness unlocks user review, not Phase 03 execution. Explicit approval of the current revision and successful `checklists/phase-02-gate.md` validation are mandatory before `PASSED`.
