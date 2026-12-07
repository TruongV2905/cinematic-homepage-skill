# Art Direction, Design System & Asset Rules (D01–D06)

Follow `references/design/design-matrix.md` for dependencies, ownership, and guards.

## D01 — Brand Direction (`R01–R04, R11`)
- Derive **Brand Personality** (3–5 traits), **Audience Perception**, **Emotional Direction**, **Communication Priority**, **Visual Keywords** (3–5 concrete terms with visual implications, no vague buzzwords), **Anti-Directions**, and **Rationale** grounded in confirmed requirements.
- Prefer existing brand guidelines; never invent brand history, metrics, or unverified claims.

## D02 — Visual Concept (`D01, R02, R06, R07, R11`)
- Define **Concept Name**, **Aesthetic & Mood**, **Visual Language** (forms, composition, texture, depth), **Color Direction**, **Typography Direction**, **Imagery & Lighting**, **Motion Character**, **Visual Signature** (1–3 repeatable motifs), **Anti-Directions**, and **Trade-offs**.
- Establish one coherent visual language; classify references as mandatory constraints, inspiration, or anti-references (extract principles, never copy layouts/assets). Avoid costly previews for unselected concepts.

## D03–D05 — Design System Tokens (`design-tokens.json`)
- **D03 Colors:** Define semantic roles (`primary`, `secondary`, `accent`, `background`, `surface`, `text`, `text_muted`, `text_on_primary`, `border`, `semantic.*`, `interaction.*`, `overlays.*`) as opaque `#RGB`/`#RRGGBB` HEX. Preserve mandatory brand colors; never rely on color alone.
  - **Contrast:** Always validate via `validate-design.mjs --tokens-only` (WCAG AA: `4.5:1` normal text, `3:1` large/UI). Required `contrast_pairs`: `text/background`, `text/surface`, `text_muted/background`, `text_on_primary/primary`. Point each pair's `foreground` and `background` directly to `#/colors/<token>` (not nested pointer chains). Mark unresolved media overlays for rendered review.
- **D04 Typography:** Select `heading` and `body` families with verified availability, `fallbacks[]`, `source_ref`, `license_ref`, and `supported_languages[]` (including user's language). Define numeric `size`, integer `weight` (`100–900`), and numeric `line_height` for all 7 scale roles (`display`, `h1`, `h2`, `h3`, `body`, `caption`, `button`). Keep weights lean.
- **D05 Layout:** Define ascending integer `breakpoints` (`mobile: 0`, `tablet`, `desktop`), `container.max_width` & `padding_inline` (`mobile`, `tablet`, `desktop`), `grid.columns` & `gutter`, non-negative `spacing` scale, **`section_spacing` (`mobile` and `desktop` integers)**, `radius`, `shadow`, and `media` (`aspect_ratios`, `object_fit`, **`overflow`**). Preserve visible CTA, keyboard focus, and touch targets.

## D06 — Visual Asset Direction (`D02, R06, R08–R11`)
- Define **Imagery Direction**, **Product Identity Constraints**, **Material & Texture**, **Lighting & Atmosphere**, **Production Constraints**, and per-media-type table (Image / Illustration / 3D Model / Video / Environment — only where applicable).
- **Reuse & Truthfulness:** Reference `R09` for existing inventory instead of duplicating; distinguish verified assets vs. missing/unverified candidates; never fabricate availability or usage rights; never assume realtime 3D or heavy video is required unless justified.
- **Fallbacks & Boundary:** Specify labeled placeholders (with intended proportions/aspect ratio) or static alternatives for unavailable media; defer geometry, UVs, textures, render-mode selection, and export formats to Phase 03–05 unless required by a hard constraint.
