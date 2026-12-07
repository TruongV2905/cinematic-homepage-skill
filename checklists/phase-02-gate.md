# Phase 02 — Quality Gate

Authoritative checklist enforced by `scripts/validate-design.mjs` (and `--approve --mark-passed` in `scripts/update-design.mjs`). Load manually only when CLI validation fails ambiguously or manual visual verification is performed.

## 1. Entry & Revision Integrity
- [ ] `phases["01"].status == "PASSED"` and `requirements_revision` equals Phase 01's `revision`, `approved_revision`, and `published_revision`.
- [ ] `design-tokens.json#/metadata` and `dependency_revisions` match `workflow-state.json` revisions.
- [ ] `approval_revision === design_revision` and `published_revision === design_revision` before `PASSED`.

## 2. Decision & Artifact Readiness
- [ ] All `D01–D08` have `maturity: "COMPLETE"`, `status` in `{CLEAR, CONFIRMED, DELEGATED}`, zero `validation_stale`/`review_required`/`pending_section_changes`, zero `OPEN` blockers, and valid `delegated_scope` / `deferred_design_details` (`blocks_phase_03: false`).
- [ ] `ART-DIRECTION.md` has zero `{{...}}` placeholders and preserves `<!-- CUSTOM_NOTES -->`.
- [ ] `design-tokens.json` passes `validate-design.mjs --tokens-only` (all required colors, computed contrast pairs, font metadata/licenses/languages, numeric type scale, breakpoints, grid, spacing, `section_spacing.{mobile,desktop}`, `media.overflow`).
- [ ] `wireframes/desktop.svg` and `mobile.svg` have valid dimensions/viewBox, safe self-contained SVG, valid unique `SEC-` IDs, CTA visibility, and consistent cross-viewport inventory (with documented `responsive_exceptions` if any).
- [ ] `styleframes/hero.*` and `key-section.*` reference two **distinct** active sections, match decoded image format & dimensions, label placeholders accurately, and document `prefers-reduced-motion` / media-unavailable fallbacks in `ART-DIRECTION.md#d08-motion-direction`.
- [ ] Visual inspection completed on rendered wireframes and decoded styleframes; `validate-design.mjs` returns `PASS_WITH_REVIEW` with 0 errors before setting `PASSED` and unlocking Phase `03`.
