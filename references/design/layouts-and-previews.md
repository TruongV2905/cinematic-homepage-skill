# Wireframes, Styleframes & Motion Rules (D07–D08)

Follow `references/design/design-matrix.md` for dependencies and ownership.

## D07 — Wireframes (`wireframes/desktop.svg`, `wireframes/mobile.svg`)
- **Content & Hierarchy:** Prioritize confirmed content (`R05`), business objectives, and primary CTA (`R04`). Establish provisional narrative flow; defer final copywriting, shot lists, and animation triggers to Phase 03. Label unavailable assets/copy with dimensions or aspect ratios; never invent product claims or testimonials.
- **Section Identity:** Wrap every section in `<g id="SEC-...">` matching `^SEC-[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$` (no duplicate SVG IDs, no trailing hyphens, never reuse retired IDs). Desktop defines the canonical section inventory and order; mobile recomposes content cleanly rather than shrinking desktop proportionally.
- **SVG Contract:** Default widths `1440` (desktop) and `390` (mobile) unless confirmed viewport targets differ. Set explicit `width`, `height`, and `viewBox` on `<svg>` expanding height to fit all sections. Keep SVGs self-contained (zero `<script>`, `foreignObject`, `<iframe>`, external `href`/`url()`, or `on*=` handlers).
- **Section Changes:** Record add/remove/reorder/split/merge/migrate requests via `section_changes`; route confirmed content-scope changes through `R05` in Phase 01. Document justified mobile differences under `D07.responsive_exceptions` (`mobile_omitted_ids`, `mobile_only_ids`, `mobile_order`).
- **Artifacts:** Record `D07.artifacts = { "desktop": "wireframes/desktop.svg", "mobile": "wireframes/mobile.svg" }` and `value_ref = ["wireframes/desktop.svg", "wireframes/mobile.svg"]`. Visually inspect rendered SVGs for overlap, clipping, CTA prominence, and reading order.

## D08 — Styleframes & Motion Direction (`styleframes/hero.*`, `styleframes/key-section.*`)
- **Two Distinct Previews:** Generate one `hero` preview (`SEC-HERO`) and one `key_section` preview from a **different** section in `desktop.svg` (selected by storytelling complexity or business value). Apply resolved tokens (`D03–D05`), `D01` anti-directions, `D02` visual signature, and `D06` labeled placeholders.
- **Format Contract:** Allow static `.webp` (preferred), `.png`, `.jpg`, or `.jpeg` only (no animated WebP). **File header magic bytes must match file extension** (never rename a PNG to `.webp`). Match `D08.previews.{hero,key_section}` `{ section_id, path, width, height }` to actual decoded image dimensions.
- **Capability & Efficiency:** Prefer deterministic rendering/composition for exact text, tokens, and layout fidelity; use image generation for visual media when available. Reuse unchanged previews on delta revisions. Styleframes are design references, not final production assets.
- **Motion & Fallbacks (`ART-DIRECTION.md#d08-motion-direction`):** Define motion purpose, visual rhythm, reveal character, section continuity, media behavior, **`prefers-reduced-motion` static/reduced fallback**, media-unavailable fallback, and rendered validation notes. Defer shot choreography to Phase 03 and GSAP timelines to Phase 07.
- **Visual Review:** Inspect decoded preview images and record `value_ref = ["styleframes/hero.webp", "styleframes/key-section.webp", "ART-DIRECTION.md#d08-motion-direction"]` (using actual relative paths).
