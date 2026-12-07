# Styleframe Rules

## 1. Scope

Resolve `D08` using requirements and dependencies declared in `references/design/design-matrix.md`.

Translate resolved design decisions into representative visual previews. Exclude production assets, detailed shots, camera trajectories, animation timelines, and production code.

## 2. Styleframe Composition

- **Design Fidelity:** Apply resolved design tokens, `D01` anti-directions, `D02` visual signature, and `D06` asset direction without inventing conflicting values.
- **Layout Fidelity:** Preserve corresponding `D07` section IDs, hierarchy, CTA placement, and composition; route material layout changes through `D07`.
- **Visual Hierarchy:** Establish clear focal points, readable typography, intentional depth, and consistent visual emphasis.
- **Visual Continuity:** Maintain a coherent visual language across frames while allowing section-specific composition.
- **Placeholders:** Label unavailable assets and provisional content; preserve intended proportions without fabricating product evidence.
- **Accessibility:** Preserve readable content, CTA visibility, and verified contrast pairs; static previews do not prove runtime accessibility.

## 3. Preview Generation

- **Hero:** Produce one styleframe representing the primary visual identity and homepage objective.
- **Key Section:** Select one distinct section from the current `D07` inventory based on storytelling importance, visual complexity, or business value.
- **Responsive:** Preserve `D07` desktop/mobile intent; generate additional viewport previews only when required or materially useful.
- **Deterministic First:** Prefer rendered composition for exact text, design tokens, and layout fidelity; use image generation for visual media when appropriate.
- **Capability:** Verify available generation, rendering, and format-export capabilities before execution.
- **Efficiency:** Reuse valid previews and assets; avoid high-fidelity variants for unselected concepts or unchanged sections.

## 4. Motion Direction

Define motion purpose, visual rhythm, reveal character, section continuity, and intended media behavior where applicable.

Specify reduced-motion and media-unavailable fallbacks that preserve essential content and CTA.

Document capability-dependent assumptions; defer detailed choreography to Phase 03 and implementation to Phase 07 according to the design matrix.

## 5. Artifact Contract

Produce under `docs/homepage/`:

| Artifact                       | Preferred Format | Section Reference       |
| :----------------------------- | :--------------- | :---------------------- |
| `styleframes/hero.webp`        | WebP             | Hero section ID         |
| `styleframes/key-section.webp` | WebP             | Selected key section ID |

- **Format Allowlist:** Permit static `.webp`, `.png`, `.jpg`, and `.jpeg` only. Prefer WebP; use fallback formats only when preferred export is unavailable, incompatible, or violates confirmed requirements.
- **Format Integrity:** File extension, detected image format, and decodable content must match. Never rename an extension as a substitute for conversion.
- **Dimensions:** Match the corresponding wireframe region and viewport intent; record actual width, height, and viewport reference.
- **Identity:** Record canonical `section_id`, relative artifact path, generation method, and relevant dependency revisions in `D08` preview metadata.
- **Fallback:** Use only formats supported by the validator; record actual paths and format exceptions. Do not mark unsupported or missing artifacts as complete.

Generation intermediates are not final styleframes. Styleframes are design references, not production assets.

## 6. Validation & Revision

- **Deterministic:** Execute `scripts/validate-design.mjs` for file existence, format integrity, dimensions, section references, distinct required previews, and dependency freshness.
- **Visual:** Inspect actual previews for layout fidelity, token consistency, hierarchy, readability, visual continuity, CTA visibility, and placeholder accuracy.
- **Media Contrast:** Validate computable pairs through the design validator; document readable fallbacks and deadlines for unresolved rendered-media checks.
- **Section Changes:** Reconcile preview references with the current `D07` inventory; replace removed representative sections and invalidate orphaned references.
- **Delta:** Regenerate only previews affected by changed tokens, layouts, assets, or visual decisions; preserve unaffected previews after dependency review.

Follow revision handling in `workflows/phase-02-design.md` and feedback rules in `references/design/design-proposal-rules.md`, regardless of the current phase. Never report unsupported or unexecuted checks as passed.

## 7. Output

Styleframe artifacts own visual previews. Record motion direction, fallback rules, and material rationale under `ART-DIRECTION.md#d08-motion-direction`.

Track preview metadata and decision status under `workflow-state.json#/design_decisions/D08`; do not duplicate canonical design values.

Apply the `D08` completion criteria from `references/design/design-matrix.md` before Phase 02 gate validation.
