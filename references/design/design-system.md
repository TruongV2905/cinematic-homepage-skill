# Design System

## 1. Scope

Resolve `D03–D05` from their declared dependencies and relevant requirements in `references/design/design-matrix.md`.

Translate the selected visual concept into reusable, responsive design tokens. Preserve `D01` anti-directions, `D02` visual signature, and confirmed brand constraints. Do not define section layouts or implementation code.

## 2. General Rules

- **Reuse First:** Preserve compatible existing tokens; extend rather than replace without justification.
- **Semantic Tokens:** Define values by functional role, not appearance alone. Avoid redundant aliases, arbitrary values, and unnecessary variants.
- **Consistency:** Derive related tokens from coherent scales; allow exceptions only with documented rationale.
- **Feasibility:** Use implementable values, available fonts, and supported responsive behavior; distinguish unverified resources from available resources.

## 3. D03 — Color System

- **Palette:** Define primary, secondary, accent, background, surface, text, muted text, border, and applicable semantic roles.
- **Interaction:** Define relevant interaction states; never rely on color alone to communicate meaning.
- **Contrast:** Validate actual foreground/background pairs using `scripts/validate-design.mjs`. Never estimate contrast ratios through model reasoning. Use WCAG AA thresholds and unrounded results.
- **Brand Constraints:** Preserve mandatory colors; resolve failed contrast through accessible usage combinations or approved alternatives.
- **Media Overlays:** Define readable text treatments over media. Mark contrast involving unresolved imagery, gradients, or transparency for rendered validation.

## 4. D04 — Typography System

- **Font Families:** Select heading/body fonts with verified availability, suitable licensing, language coverage, and system fallbacks.
- **Type Scale:** Define display, heading, body, and supporting text roles with size, weight, line height, and applicable letter spacing.
- **Responsive Typography:** Define scaling behavior and readable limits across target screen sizes; prevent clipping and excessive line lengths.
- **Hierarchy:** Preserve content priority and CTA clarity; avoid decorative typography that compromises readability.
- **Efficiency:** Minimize unnecessary font families, weights, and loading overhead.

## 5. D05 — Layout System

- **Grid:** Define container widths, columns, gutters, alignment, and responsive behavior.
- **Spacing:** Establish a consistent spacing scale for components and sections; avoid arbitrary one-off values.
- **Components:** Define reusable button, card, navigation, border, radius, shadow, and focus styles where applicable.
- **Responsive Rules:** Use content-driven breakpoints, flexible dimensions, and mobile-compatible composition.
- **Media:** Define aspect-ratio and overflow rules for visual containers without prescribing individual section layouts.
- **Usability:** Preserve readable content, visible CTA, keyboard focus, and usable touch targets.

## 6. Validation & Refinement

- Execute `scripts/validate-design.mjs` for deterministic token and contrast validation. Never report unverified checks as passed.
- Check alignment with the approved concept and relevant anti-directions; resolve conflicts through `references/design/design-proposal-rules.md`.
- Process only affected token groups and dependent artifacts during revisions, following `workflows/phase-02-design.md`.

## 7. Output

Use numeric pixel values for validated layout lengths and font sizes, numeric line heights and weights, and `#/colors/...` references for computed contrast pairs. Use `templates/design-tokens.template.json` to record canonical values under `design-tokens.json#/colors`, `#/typography`, and `#/layout`.

Record material rationale and exceptions in `ART-DIRECTION.md` without duplicating token values.

Track `D03–D05` metadata in `workflow-state.json#/design_decisions`. Apply their completion criteria from the design matrix and pass valid tokens to dependent decisions.
