# Wireframe Rules

## 1. Scope

Resolve `D07` using requirements and dependencies declared in `references/design/design-matrix.md`. Translate resolved design decisions into responsive homepage layouts; exclude final styling, detailed storyboards, motion timelines, and production code.

## 2. Composition Rules

- **Content First:** Prioritize confirmed content, business objectives, and primary CTA; decorative media must not obscure essential information.
- **Section Identity:** Assign stable, unique, semantic IDs in `SEC-` prefixed `UPPER_KEBAB_CASE` (`SEC-HERO`, `SEC-PRODUCT-DETAILS`). Start names with a letter; prohibit empty segments, trailing hyphens, and reuse of retired IDs.
- **Hierarchy:** Define section purpose, content order, focal point, applicable CTA, and media regions.
- **Design Consistency:** Apply `D01` anti-directions, `D02` visual signature, and relevant `D04–D06` decisions without redefining design values.
- **Storytelling:** Establish provisional narrative order and section relationships; defer detailed scenes, shots, transitions, and triggers to Phase 03.
- **Placeholders:** Label unavailable content and assets with intended dimensions or aspect ratios; never invent business claims or evidence.

## 3. Responsive Layout

- **Desktop:** Apply grid, container, spacing, typography, and alignment rules from `design-tokens.json`.
- **Mobile:** Recompose rather than proportionally shrink desktop layouts; preserve essential content, navigation, and primary CTA.
- **Media:** Reserve suitable regions for imagery, video, or 3D, with documented static or lightweight fallbacks where applicable.
- **Accessibility:** Preserve logical reading order, visible controls, keyboard navigation intent, and usable touch targets.
- **Continuity:** Maintain section identity and semantic relationships across viewports. Document justified visibility or ordering differences; never omit mandatory content.
- **Adaptability:** Respect confirmed viewport ranges and content-driven breakpoints; avoid layouts dependent on a single fixed screen width.

## 4. Artifact Contract

Produce under `docs/homepage/`:

| Artifact                 | Format | Default Width |
| :----------------------- | :----- | :------------ |
| `wireframes/desktop.svg` | SVG    | 1440px        |
| `wireframes/mobile.svg`  | SVG    | 390px         |

Confirmed viewport targets override defaults. Set explicit dimensions and `viewBox`; expand height to accommodate all required sections.

Represent each section with a machine-readable SVG `<g id="SEC-...">`, visible ID, structural boundaries, content hierarchy, and applicable CTA/media placeholders.

The desktop wireframe defines the canonical section inventory and order; the mobile wireframe derives from it with documented responsive exceptions.

Keep previews self-contained, lightweight, and free of scripts or external resources. Follow `workflows/phase-02-design.md` for format alternatives; preserve equivalent machine-readable identity and validation capability.

## 5. Section Changes & Future Requirements

| Operation        | Identity Policy                                                                                        |
| :--------------- | :----------------------------------------------------------------------------------------------------- |
| Add              | Assign a new unique ID and define purpose, placement, and media needs.                                 |
| Remove           | Retire the ID and identify dependent references.                                                       |
| Reorder / Modify | Preserve IDs when semantic identity remains unchanged.                                                 |
| Split / Merge    | Preserve valid identities; assign new IDs where necessary and record replaced ID mappings.             |
| ID Migration     | Never silently rename or normalize existing IDs; update affected references through revision handling. |

Route changes to confirmed content scope through `R05` and other affected R-IDs in Phase 01. Layout-only changes remain within `D07`. Never remove mandatory content or expand confirmed scope without authorization.

Update affected viewports, evaluate actual downstream dependencies, and preserve unaffected work. Follow `workflows/phase-02-design.md` for revision handling and `references/design/design-proposal-rules.md` for feedback, regardless of the current phase.

## 6. Validation & Refinement

- **Deterministic:** Execute `scripts/validate-design.mjs` for artifact existence, format, dimensions, section ID syntax, uniqueness, retired ID conflicts, and cross-viewport consistency.
- **Coverage:** Verify canonical section inventory against current requirements; validate documented responsive exceptions and dependent references.
- **Visual:** Inspect rendered previews for clipping, overlap, hierarchy, CTA visibility, media fallbacks, and unintended overflow.
- **Consistency:** Verify alignment with resolved design decisions. Never report unexecuted or unsupported checks as passed.
- **Delta:** Regenerate only affected sections or viewports; revalidate affected outputs and synchronize revisions through the workflow.

## 7. Output

Wireframes own layout values and section structure. Record material rationale, responsive exceptions, retired IDs, and ID migrations under `ART-DIRECTION.md` without duplicating layouts.

Track metadata and artifact references in `workflow-state.json#/design_decisions/D07`. Apply the design matrix completion criteria before passing valid layouts to `D08` and Phase 03.
