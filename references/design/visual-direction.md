# Visual Direction

## 1. Scope

Resolve `D02` from `D01` and relevant `R02`, `R06`, `R07`, and `R11`. Follow `references/design/design-matrix.md` for dependencies and completion criteria.

Define an implementable visual concept, not final design tokens, section layouts, production assets, or motion specifications.

## 2. Visual Concept Framework

| Dimension            | Define                                                |
| :------------------- | :---------------------------------------------------- |
| Aesthetic            | Primary style and observable visual characteristics   |
| Mood                 | Atmosphere and intended emotional response            |
| Visual Language      | Forms, composition principles, textures, and depth    |
| Color Direction      | Temperature, tonal relationships, and contrast intent |
| Typography Direction | Typographic character and hierarchy intent            |
| Imagery & Lighting   | Subject treatment, lighting, and material intent      |
| Motion Character     | Movement quality and rhythm, if applicable            |
| Visual Signature     | 1–3 distinctive, repeatable visual motifs             |

## 3. Concept Development

- **Reuse First:** Retain an existing approved concept if its source requirements and dependencies remain valid.
- **Operational Clarity:** Translate `D01` keywords into observable visual characteristics; generic labels are insufficient without execution implications.
- **Reference Analysis:** Classify references as mandatory constraints, inspiration, or anti-references; extract applicable principles rather than copying layouts or assets.
- **Coherence:** Establish one primary visual language; combine styles only when their roles are complementary and justified.
- **Distinctiveness:** Define a recognizable visual signature grounded in the product and brand, not arbitrary decoration or current trends.
- **Feasibility:** Consider available assets, responsive composition, accessibility, performance constraints, and viable fallbacks. Treat unverified capabilities as assumptions, not guarantees.

## 4. Concept Selection

Evaluate concepts qualitatively against brand alignment, audience perception, business objectives, visual distinctiveness, feasibility, and material trade-offs.

Reject hard-constraint violations and evaluate concepts against `D01` anti-directions; resolve deviations through explicit user approval before selection. Resolve reference conflicts according to confirmed requirements; escalate unresolved material conflicts.

Follow `references/design/design-proposal-rules.md` for recommendations, alternatives, feedback, and approval. Use lightweight moodboards only when useful; avoid high-fidelity previews for unselected concepts.

Resolve one primary concept before dependent design operations. Pass actionable direction to downstream decisions according to the design matrix.

## 5. Output

Record the concept name, visual characteristics, visual signature, rationale, reference sources, anti-directions, and material constraints under `ART-DIRECTION.md#d02-visual-concept`.

Track decision metadata in `workflow-state.json#/design_decisions/D02`; do not duplicate concept content in state.

Apply the `D02` completion criteria from `references/design/design-matrix.md`.
