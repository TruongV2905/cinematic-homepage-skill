# Asset Direction

## 1. Scope

Resolve `D06` using requirements and dependencies declared in `references/design/design-matrix.md`.

Translate the selected visual concept into actionable media and asset direction. Exclude final asset production, render-mode selection, detailed camera planning, and production specifications.

## 2. Visual Asset Rules

- **Visual Fidelity:** Preserve `D01` anti-directions, `D02` visual signature, and confirmed brand constraints.
- **Imagery:** Define subject treatment, composition character, visual depth, and photographic or illustrative direction.
- **Materials & Textures:** Define intended surface characteristics, reflectivity, texture, and material appearance where applicable.
- **Lighting:** Establish lighting character, tonal contrast, shadow treatment, and atmosphere consistent with the visual concept.
- **Continuity:** Preserve recognizable product identity and consistent visual treatment across media types.
- **Accessibility:** Ensure media supports content clarity and CTA visibility rather than replacing essential information.

## 3. Media Direction

| Media Type            | Define When Applicable                                                   |
| :-------------------- | :----------------------------------------------------------------------- |
| Image                 | Subject, composition, visual treatment, aspect-ratio intent              |
| Illustration          | Shape language, detail level, visual consistency                         |
| 3D Model              | Subject identity, silhouette, material appearance, intended presentation |
| Video                 | Visual atmosphere, intended narrative role, cinematic character          |
| Texture / Environment | Surface character, lighting intent, environmental context                |

Select media candidates according to visual intent, user requirements, available resources, and feasibility. Never assume heavy video or realtime 3D is required. Final render-mode selection belongs to Phase 03.

## 4. Asset Availability & Fallbacks

- **Reuse First:** Inspect relevant existing assets before proposing new production; preserve compatible assets and source references.
- **Availability:** Distinguish verified available assets, missing assets, and unverified candidates; never fabricate availability, quality, or usage rights.
- **Capability:** Treat unverified generation, rendering, and export capabilities as assumptions. Verify production capabilities in the responsible phase.
- **Fallback:** Define labeled placeholders or suitable static alternatives for unavailable media; preserve intended proportions, essential content, and CTA.
- **Production Boundary:** Defer final geometry, UVs, textures, export formats, rendering settings, and asset budgets to the appropriate downstream phase unless earlier resolution is required by a hard constraint.

## 5. Validation & Revision

- Verify alignment with the selected concept, product identity, available resources, licensing constraints, and responsive intent.
- Escalate material conflicts through `references/design/design-proposal-rules.md`; never resolve them by silently changing approved decisions.
- On asset, requirement, or concept changes, review only affected media directions, wireframes, styleframes, and downstream dependencies.
- Follow revision handling in `workflows/phase-02-design.md`; never trigger production solely because an asset direction changed.

## 6. Output

Record media direction, asset source references, availability, material/lighting intent, fallback strategy, assumptions, and production constraints under `ART-DIRECTION.md#d06-visual-asset-direction`.

Track decision metadata in `workflow-state.json#/design_decisions/D06`; reference `R09` for existing asset inventory instead of duplicating it.

Apply the `D06` completion criteria from the design matrix. Pass actionable direction to `D07`, `D08`, and downstream phases according to actual dependencies.
