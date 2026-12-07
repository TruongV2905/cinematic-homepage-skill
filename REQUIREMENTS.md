# Homepage Requirements Specification

- **Document Status:** MVR_BASELINE
- **Revision:** 1
- **Published Revision:** 1
- **Approved Revision:** 1
- **Review Status:** APPROVED
- **Last Updated:** 2026-12-07T09:06:15+00:00

---

## 1. Project Overview & Business Alignment

### R01 — Project Overview

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** user
- **Summary:** Cinematic homepage for Aether Chrono, a Swiss luxury mechanical watch brand.

### R03 — Target Audience

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** user
- **Primary Audience:** Luxury watch collectors (B2C).

### R04 — Business Objectives

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** user
- **Objectives & CTA:** Primary goal: Schedule a Private Viewing at the boutique. Primary CTA: "Book Private Viewing".
- **Constraints:** Primary CTA text must be "Book Private Viewing"

---

## 2. Brand & Visual Direction

### R02 — Brand Identity

- **Status / Maturity:** `DEFERRED` / `INITIAL`
- **Source:** user
- **Details:** Brand name: Aether Chrono (Swiss luxury mechanical watch brand). Final palette and typography deferred to Phase 02.

### R06 — Visual Direction

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** user
- **Initial Direction:** Dark chiaroscuro macro cinematography.

---

## 3. Content, Storytelling & Motion

### R05 — Content Structure

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** agent
- **Sections & Scope:** Provisional flow: Hero (Timepiece Reveal) -> Craftsmanship & Horology -> Movement Macro Details -> Atelier Heritage -> Private Viewing CTA.

### R07 — Storytelling

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** agent
- **Narrative Direction:** Intimate horological reveal: emerging from shadow into macro mechanical precision, culminating in a boutique Private Viewing invitation.

### R08 — Motion & Interaction

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** user
- **Motion Direction:** Smooth performance on desktop and mobile with prefers-reduced-motion support.
- **Constraints:** Smooth performance on desktop and mobile; Full prefers-reduced-motion support

---

## 4. Assets, Technical Specs & Constraints

### R09 — Asset Availability

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** user
- **Inventory & Fallback Strategy:** No 3D models currently available; use labeled placeholders in Phase 02.

### R10 — Technical Requirements

- **Status / Maturity:** `CLEAR` / `INITIAL`
- **Source:** workspace
- **Specifications:** Existing workspace stack: React 19, TypeScript, Vite 8; responsive desktop and mobile browsers.

### R11 — Constraints

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** user
- **Hard & Soft Constraints:** Hard constraints: smooth desktop/mobile performance, prefers-reduced-motion support, labeled placeholders in Phase 02.

---

## 5. Acceptance Criteria (R12)

- **Status / Maturity:** `CONFIRMED` / `INITIAL`
- **Source:** agent
- [ ] Homepage reflects Aether Chrono dark chiaroscuro macro aesthetic with labeled placeholders for pending 3D assets.
- [ ] Primary CTA "Book Private Viewing" is prominent and functional.
- [ ] Smooth responsive usability across desktop and mobile viewports.
- [ ] Honors prefers-reduced-motion with clean static/reduced-motion fallback.
- [ ] Production build (npm run build) succeeds cleanly.

---

## 6. Proposals, Assumptions & Delegated Decisions

### Accepted / Active Proposals & Delegated Decisions

| Requirement | Decision / Value | Authority | Scope & Rationale |
| :---------- | :--------------- | :-------- | :---------------- |
| - | None | - | - |

### Explicit Assumptions (`ASSUMED`)

| Requirement | Provisional Default | Rationale |
| :---------- | :------------------ | :-------- |
| - | None | - |

---

## 7. Deferred Decisions & Resolution Deadlines

| Requirement | Unresolved Detail | Reason for Deferral | Resolve Before | Affected Phases |
| :---------- | :---------------- | :------------------ | :------------- | :-------------- |
| R02 | Final color palette, typography, and brand design tokens | To be defined during Art Direction based on dark chiaroscuro luxury aesthetic | Phase 02 | 02, 03, 06 |
| R05 | Final section hierarchy and copywriting | To be finalized during Storyboard phase | Phase 03 | 03, 06 |
| R06 | Final lighting, palette, typography, and styleframes | To be refined in Art Direction | Phase 02 | 02, 03 |
| R07 | Shot-by-shot storyboard and narrative pacing | To be designed in Storyboard phase | Phase 03 | 03, 04, 05, 07 |
| R08 | Asset motion specs and browser scroll timelines | Asset motion resolved in Phase 04/05; browser timelines in Phase 07 | Phase 07 | 04, 05, 07 |
| R09 | Production 3D models, macro renders, or video assets | Placeholder-first approach in Phase 02; final assets planned for Phase 04/05 | Phase 04 | 04, 05 |

---

## 8. Unresolved Blockers

None.

---

## 9. Confirmation & Change History

| Revision | Change Type | Affected IDs | Summary | Source | Timestamp |
| :------- | :---------- | :----------- | :------ | :----- | :-------- |
| 1 | `ENRICHMENT` | R01, R02, R03, R04, R05, R06, R07, R08, R09, R10, R11, R12 | Initial /specify extraction for Aether Chrono luxury mechanical watch homepage | user, agent, workspace | 2026-12-07T09:05:16+00:00 |
| 1 | `APPROVAL` | R05, R07, R12 | Proposals accepted during baseline review | user_approval | 2026-12-07T09:06:15+00:00 |
