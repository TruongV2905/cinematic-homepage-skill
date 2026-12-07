# Phase 02 — Art Direction

## 1. Objective & Artifacts

Transform confirmed Phase 01 requirements (`PASSED`) into an approved Art Direction baseline (`D01–D08`) under `<project>/docs/homepage/`:
- `ART-DIRECTION.md` — rationale, brand/visual/asset/motion direction
- `design-tokens.json` — canonical color, typography & layout tokens
- `wireframes/desktop.svg`, `wireframes/mobile.svg` — responsive section wireframes (`1440px` / `390px`)
- `styleframes/hero.*`, `styleframes/key-section.*` — two distinct static previews (`.webp` preferred; `.png`/`.jpg` permitted)
- `workflow-state.json` — Phase 02 state, `design_decisions`, `design_interaction`

Exclude production 3D/video assets, detailed shot storyboards, frontend code, and GSAP timelines.

## 2. Selective Resource Loading

Resolve paths relative to `<skill>`. Never preload unused files, `templates/*`, `checklists/phase-02-gate.md`, or `.mjs` source files unless debugging a script error.

| Operation | Load Only When |
| :--- | :--- |
| `references/design/design-matrix.md` | Starting or evaluating `D01–D08` |
| `references/design/art-and-tokens.md` | Defining/updating `D01–D06` (brand, concept, tokens, assets) |
| `references/design/layouts-and-previews.md` | Producing/updating `D07–D08` (wireframes, styleframes, motion) |
| `references/design/design-proposal-rules.md` | Asking user questions, offering concept alternatives, or handling partial replies |
| `references/shared/change-management.md` | Handling `/revise 02` or Phase 01 requirement sync changes |
| `checklists/phase-02-gate.md` | `validate-design.mjs` fails ambiguously or manual gate review |

## 3. Deterministic CLI Quick Reference

Run scripts from `<project>` (`<skill>` = skill root). **Never read templates or hand-write `workflow-state.json` / `ART-DIRECTION.md` / `design-tokens.json` boilerplate** — use `update-design.mjs` instead, and pipe JSON via `--payload-stdin` (do not leave temp `patch.json` files in `<project>`).

1. **1-Call Init + Draft Creation + Token/Draft Validation:**
   ```powershell
   @'
   {
     "project_name": "Project Name",
     "source": "agent",
     "reason": "Initial Phase 02 art direction draft",
     "change": "Create D01-D08 baseline",
     "affected_phases": [],
     "tokens_merge": {
       "colors": {
         "primary": "#C8A26A", "secondary": "#8C7352", "accent": "#E2C492",
         "background": "#0B0A09", "surface": "#161412", "text": "#F4EFE6",
         "text_muted": "#B5AEA2", "text_on_primary": "#0B0A09", "border": "#2E2A25",
         "semantic": {"success": "#4CAF50", "warning": "#E5A93C", "error": "#E05A47", "info": "#6AA9E9"},
         "interaction": {"hover": "#D8B682", "active": "#B48F57", "focus": "#E2C492", "disabled": "#4A4640"},
         "overlays": {"media_scrim": {"color": "#0B0A09", "opacity": 0.65}, "text_on_media": "#F4EFE6", "fallback_background_ref": "#/colors/surface"}
       },
       "typography": {
         "families": {
           "heading": {"family": "Cormorant Garamond", "fallbacks": ["Georgia", "serif"], "source_ref": "Google Fonts", "license_ref": "OFL-1.1", "supported_languages": ["en", "vi"]},
           "body": {"family": "Inter", "fallbacks": ["system-ui", "sans-serif"], "source_ref": "Google Fonts", "license_ref": "OFL-1.1", "supported_languages": ["en", "vi"]}
         },
         "scale": {
           "display": {"size": 64, "weight": 600, "line_height": 1.05, "letter_spacing": -0.02},
           "h1": {"size": 48, "weight": 600, "line_height": 1.1, "letter_spacing": -0.015},
           "h2": {"size": 36, "weight": 500, "line_height": 1.2, "letter_spacing": -0.01},
           "h3": {"size": 24, "weight": 500, "line_height": 1.3, "letter_spacing": 0},
           "body": {"size": 16, "weight": 400, "line_height": 1.6, "letter_spacing": 0},
           "caption": {"size": 13, "weight": 400, "line_height": 1.4, "letter_spacing": 0.02},
           "button": {"size": 14, "weight": 600, "line_height": 1.2, "letter_spacing": 0.04}
         }
       },
       "layout": {
         "breakpoints": {"mobile": 0, "tablet": 768, "desktop": 1280},
         "container": {"max_width": 1280, "padding_inline": {"mobile": 20, "tablet": 32, "desktop": 64}},
         "grid": {"columns": {"mobile": 4, "tablet": 8, "desktop": 12}, "gutter": {"mobile": 16, "tablet": 24, "desktop": 24}},
         "spacing": {"xs": 4, "sm": 8, "md": 16, "lg": 24, "xl": 32, "2xl": 48, "3xl": 64},
         "section_spacing": {"mobile": 64, "desktop": 120},
         "radius": {"none": "0px", "sm": 4, "md": 8, "lg": 16, "full": "9999px"},
         "shadow": {"none": "none", "sm": "0 2px 8px rgba(0,0,0,0.3)", "md": "0 8px 24px rgba(0,0,0,0.4)", "lg": "0 16px 48px rgba(0,0,0,0.5)"},
         "media": {"aspect_ratios": {"hero": "16:9", "card": "4:3"}, "object_fit": "cover", "overflow": "hidden"}
       }
     },
     "section_updates": {
       "D01": "- **Requirement References:** R01-R04, R11\n- **Brand Personality:** ...\n- **Visual Keywords:** ...\n- **Rationale:** ...",
       "D02": "- **Requirement References:** R02, R06, R07, R11\n- **Concept:** ...\n- **Visual Signature:** ...\n- **Rationale & Trade-offs:** ...",
       "D06": "- **Requirement References:** R06, R08-R11\n- **Imagery & Lighting:** ...\n- **Fallback:** Labeled placeholders\n- **Existing Asset Inventory:** REQUIREMENTS.md — R09",
       "D07": "- **Desktop / Mobile:** `wireframes/desktop.svg`, `wireframes/mobile.svg`\n- **Layout Rationale:** ...",
       "D08": "- **Motion Purpose:** ...\n- **Reduced-Motion Fallback:** Static high-contrast frame\n- **Media-Unavailable Fallback:** Labeled placeholder"
     },
     "decision_updates": {
       "D01": {"status": "CLEAR", "maturity": "COMPLETE", "source": "user"},
       "D02": {"status": "CLEAR", "maturity": "COMPLETE", "source": "user"},
       "D03": {"status": "DELEGATED", "maturity": "COMPLETE", "source": "agent", "delegated_scope": "Palette & contrast"},
       "D04": {"status": "DELEGATED", "maturity": "COMPLETE", "source": "agent", "delegated_scope": "Typography"},
       "D05": {"status": "DELEGATED", "maturity": "COMPLETE", "source": "agent", "delegated_scope": "Grid & spacing"},
       "D06": {"status": "CLEAR", "maturity": "COMPLETE", "source": "user"},
       "D07": {"status": "DELEGATED", "maturity": "COMPLETE", "source": "agent", "delegated_scope": "Wireframes", "artifacts": {"desktop": "wireframes/desktop.svg", "mobile": "wireframes/mobile.svg"}},
       "D08": {"status": "CLEAR", "maturity": "COMPLETE", "source": "agent", "previews": {"hero": {"section_id": "SEC-HERO", "path": "styleframes/hero.webp", "width": 1440, "height": 900}, "key_section": {"section_id": "SEC-MOVEMENT", "path": "styleframes/key-section.webp", "width": 1440, "height": 900}}}
     },
     "deferred_design_details": [{"parent_id": "D06", "detail": "...", "reason": "...", "resolution_deadline": "Phase 04", "blocks_phase_03": false, "fallback": "...", "affected_phases": ["04"]}],
     "pending_action": "REVIEW_DESIGN",
     "phase_status": "WAITING_USER"
   }
   '@ | node "<skill>/scripts/update-design.mjs" --root "<project>" --ensure-init --payload-stdin --validate-draft
   ```
   *(Notes: `--ensure-init` already seeds `colors.contrast_pairs` (`CP-001`–`CP-004`) as an array — omit `contrast_pairs` unless adding extra pairs, and always pass an array `[{id, foreground, background, type, validation_mode}]` if supplied. Generate `wireframes/desktop.svg`, `mobile.svg`, `styleframes/hero.*`, `key-section.*` before `--validate-draft`, or pass `--validate-tokens` first to check contrast before rendering previews. `section_updates` bodies must **not** contain `#` or `##` headings.)*
2. **Delta Revision / Contrast Test (`/revise 02` or Phase 01 sync):**
   - Contrast check only: `node "<skill>/scripts/validate-design.mjs" "<project>/docs/homepage" --tokens-only`
   - Delta update: pipe JSON with `expected_requirements_revision`, `expected_design_revision`, `source`, `reason`, `change`, `affected_phases`, plus `token_operations` / `tokens_merge` / `section_updates` / `decision_updates` / `section_changes` (add `"sync_requirements": true` when syncing a new Phase 01 revision) to `node "<skill>/scripts/update-design.mjs" --root "<project>" --payload-stdin`.
3. **1-Call Approve + Publish + Final Gate (Step 08):**
   `node "<skill>/scripts/update-design.mjs" --root "<project>" --approve --mark-passed`
   *(Promotes `PROPOSED` → `CONFIRMED`, clears stale/review flags, syncs `dependency_revisions`, sets `approval_revision = published_revision = design_revision`, sets `phases["02"].status = "PASSED"` + `next_available_phase = "03"`, updates `ART-DIRECTION.md` metadata/history, and enforces `validate-design.mjs`.)*

---

## 4. Execution Workflow

### Step 01 — Entry Check & Initialize / Restore
1. Read `docs/homepage/workflow-state.json` and `docs/homepage/REQUIREMENTS.md` (and existing `design-tokens.json` only if resuming/revising). Verify `phases["01"].status === "PASSED"` and `revision === approved_revision === published_revision` (block if unapproved).
2. **Fast routing:**
   - `/status`: Report Phase 02 status, `design_revision`, `approval_revision`, `published_revision`, `pending_action`, and blockers without modifying files. **STOP.**
   - `WAITING_USER` with `pending_questions` and no new reply: re-present pending questions (never bump `proposal_round`) and **STOP**.
   - Phase 01 revision newer than `requirements_revision`: reconcile affected decisions via `sync_requirements: true` before finalizing.
   - New Phase 02 session: `update-design.mjs --ensure-init` initializes `D01–D08`, `design-tokens.json`, and `ART-DIRECTION.md` automatically.

### Step 02 — Analyze & Resolve D01–D06 (`design-matrix.md`, `art-and-tokens.md`)
- Derive `D01` (Brand Direction), `D02` (Visual Concept), `D03–D05` (Design System tokens), and `D06` (Asset Direction) using confirmed requirements and workspace context.
- If the user asks for options or leaves high-impact visual choices undelegated, load `design-proposal-rules.md`, persist `pending_questions` (`increment_round: true`, `pending_action: "ANSWER_QUESTIONS"`, `phase_status: "WAITING_USER"`), present choices via `ask_question` (when available, without repeating in chat), then process replies on response (Step 03).
- Run `--tokens-only` (or `--validate-tokens`) before generating previews whenever customizing colors/fonts, so contrast failures (`< 4.5:1` / `< 3:1`) are caught before image generation.

### Step 03 — Create Wireframes & Styleframes (`layouts-and-previews.md`)
- **D07 Wireframes:** Write `docs/homepage/wireframes/desktop.svg` (`1440px` default) and `mobile.svg` (`390px` default) with valid `<g id="SEC-...">` section groups, CTA visibility, and labeled placeholders for missing media.
- **D08 Styleframes:** Generate two distinct static previews (`styleframes/hero.webp` and `styleframes/key-section.webp`, or `.png`/`.jpg` with matching file headers and `width`/`height`) representing `SEC-HERO` and one distinct key section. Define motion direction & `prefers-reduced-motion` / media fallbacks in `ART-DIRECTION.md#d08-motion-direction`.
- Visually inspect rendered wireframes and decoded styleframe images via `read_file` before requesting review.

### Step 04 — Review, Revise & Publish (`Step 07–08`)
1. Run `update-design.mjs --root "<project>" --ensure-init --payload-stdin --validate-draft` (or `--payload-stdin --validate-draft` on updates) to commit `ART-DIRECTION.md`, `design-tokens.json`, and `workflow-state.json` and run all deterministic draft checks. **Do not re-read `ART-DIRECTION.md` or `design-tokens.json` afterwards** — summarize directly from committed payload.
2. **Present Review Summary (≤ 12 bullet lines):** State current `design_revision`, `D01–D08` summary, contrast verification, paths to both wireframes and both styleframes, assumptions/deferrals (`blocks_phase_03: false`), and ask explicit approval (or requested edits). Set `WAITING_USER` + `REVIEW_DESIGN` and **STOP**.
3. **On Revision Feedback (`/revise 02` or edits):** Load `references/shared/change-management.md` (if needed), apply delta updates via `update-design.mjs --payload-stdin` (preserving unaffected artifacts and keeping `published_revision` at the old baseline until re-approved), regenerate only affected SVGs/previews, re-inspect, and re-request approval.
4. **On Explicit Approval:** Run `node "<skill>/scripts/update-design.mjs" --root "<project>" --approve --mark-passed`. Report completion in ≤ 5 concise bullets (`PASSED`, `design_revision`, key artifacts, next phase `03`) and **STOP**.

## 5. Execution Invariants

- Never execute Phase 03, invent brand facts/asset rights, defer an entire parent `D01–D08` past Phase 02, or interpret silence/delegation as final revision approval.
- Never claim `PASSED` unless `update-design.mjs --approve --mark-passed` (and `validate-design.mjs`) exited 0 with `PASS_WITH_REVIEW`.
