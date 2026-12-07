# Requirement Matrix

## 1. Hard Rules & Priority Policies

Use this matrix as an adaptive decision guide (never a mechanical R01–R12 questionnaire). Resolve only the maturity required by the current milestone. Explicit user hard constraints override default priorities and become `REQUIRED`. Never fabricate business facts, metrics, claims, asset availability, or usage rights.

| Priority | Resolution Policy |
| :--- | :--- |
| `REQUIRED` | Resolve to required maturity before its milestone via evidence, accepted proposal, or valid delegation. |
| `CONTEXTUAL` | Resolve when relevant; otherwise apply permitted reversible defaults, defer with deadline, or mark `NOT_APPLICABLE`. |
| `AGENT_PROPOSED` | Prefer agent recommendations and reversible defaults; ask only when essential. |

## 2. Overview Matrix

`Resolve Before` is the latest phase entry boundary (`01 (initial)` must be satisfied before Phase 01 completes). `Affected Phases` are candidate dependencies, not automatic rollback targets.

| ID | Category | Priority | Resolve Before | Affected Phases |
| :--- | :--- | :--- | :--- | :--- |
| `R01` | Project Overview | `REQUIRED` | 02 | 02–08 |
| `R02` | Brand Identity | `CONTEXTUAL` | 02 (initial) / 03 | 02–08 |
| `R03` | Target Audience | `REQUIRED` | 02 | 02–08 |
| `R04` | Business Objectives | `REQUIRED` | 02 | 02–08 |
| `R05` | Content Structure | `CONTEXTUAL` | 03 | 03–08 |
| `R06` | Visual Direction | `REQUIRED` | 02 (initial) / 03 | 02–08 |
| `R07` | Storytelling | `AGENT_PROPOSED` | 03 | 03–08 |
| `R08` | Motion & Interaction | `CONTEXTUAL` | 04/05 or 07 | 03–08 |
| `R09` | Asset Availability | `REQUIRED` | 02 (initial) / 04–05 | 02–08 |
| `R10` | Technical Requirements | `AGENT_PROPOSED` | 06 | 02–08 |
| `R11` | Constraints | `AGENT_PROPOSED` | Affected phase | 01–08 |
| `R12` | Acceptance Criteria | `AGENT_PROPOSED` | 01 (initial) / 06 | 02–08 |

## 3. Requirement Definitions (Discovery Priority: R01 → R04 → R03 → R06 → R09)

- **R01 — Project Overview** (`EXTRACT` / `ASK`)
  - *Collect:* Core product/service, domain, value proposition, homepage scope.
  - *MVR / Blocker:* Core product/service identified and scope clear; block if unidentified.
  - *Fallback / Defer:* Inspect workspace context and offer scope options; defer detailed value proposition copy if non-blocking. *Guard:* Never invent the core product/service.
- **R02 — Brand Identity** (`RECOMMEND`)
  - *Collect:* Brand name, logo/kit, palette, tone, visual restrictions.
  - *MVR / Defer:* Known restrictions recorded; missing details get industry-appropriate provisional direction or delegation. Defer final tokens/typography/palette to Phase 02. *Guard:* Preserve existing brand rules.
- **R03 — Target Audience** (`OFFER_OPTIONS`)
  - *Collect:* Primary segment, B2B/B2C orientation, core needs/pain points.
  - *MVR / Blocker:* Primary audience identified or validly proposed/delegated; block only if uncertainty prevents Phase 02 direction. *Guard:* Never label inferred demographics as verified facts.
- **R04 — Business Objectives** (`OFFER_OPTIONS`)
  - *Collect:* Primary homepage goal, desired visitor action, primary CTA.
  - *MVR / Blocker:* Primary objective and CTA defined or delegated; block if no actionable objective exists.
  - *Fallback / Guard:* Recommend 1 primary objective + CTA (`Contact` / `Learn More`); never invent KPIs or conversion statistics.
- **R05 — Content Structure** (`RECOMMEND`)
  - *Collect:* Mandatory sections, available copy, key messages, navigation.
  - *MVR / Defer:* Mandatory content recorded with provisional flow (e.g., `Hero → Problem/Opportunity → Solution → Benefits → Evidence → CTA`) or delegated; defer final copy/hierarchy to Phase 03. *Guard:* Never fabricate testimonials, certifications, stats, or claims.
- **R06 — Visual Direction** (`OFFER_OPTIONS`)
  - *Collect:* Aesthetic style, mood, references, anti-references.
  - *MVR / Blocker:* `INITIAL` direction clear, proposed/accepted, or delegated before Phase 02; block if no usable visual direction exists. Defer final palette, lighting, typography, and styleframes to Phase 02.
- **R07 — Storytelling** (`RECOMMEND`)
  - *Collect:* Core narrative message, emotional arc, product reveal sequence.
  - *MVR / Defer:* Main message recorded or narrative delegated (propose AIDA/story arc from R01–R04); resolve initial direction before Phase 03 and defer storyboard/shots/camera to Phase 03.
- **R08 — Motion & Interaction** (`OFFER_OPTIONS` / `DEFER`)
  - *Collect:* Scroll/cursor effects, cinematic video vs. realtime 3D vs. lightweight motion, accessibility.
  - *MVR / Defer:* Explicit motion requests recorded; fallback to lightweight scroll/micro-interactions + `prefers-reduced-motion`. Resolve asset motion before Phase 04/05 and browser timelines/GSAP/ScrollTrigger before Phase 07. *Guard:* Never assume heavy video or realtime 3D unless requested/justified.
- **R09 — Asset Availability** (`EXTRACT` / `ASK` / `RECOMMEND`)
  - *Collect:* Existing logos, imagery, video, 3D models, sources, usage rights.
  - *MVR / Blocker:* `INITIAL` inventory or provisional fallback strategy (labeled placeholders, planned Phase 04/05 production, or licensed stock) recorded; block only if uncertainty prevents Phase 02 Art Direction. *Guard:* Missing assets alone do not block Phase 02; never assume unverified rights.
- **R10 — Technical Requirements** (`RECOMMEND` / `DEFER`)
  - *Collect:* Existing stack/framework, responsive targets, browser support, hosting/integrations.
  - *MVR / Defer:* Preserve existing workspace stack and record known constraints; fallback to mobile-first, modern browsers, optimized loading. Defer new-project framework/architecture/build setup to Phase 06 unless feasibility/performance requires earlier resolution.
- **R11 — Constraints** (`ASK` / `ASSUME`)
  - *Collect:* Deadlines, budget, performance/bundle budgets, licensing/technical limits.
  - *MVR / Blocker:* Explicit hard constraints recorded; block on unresolved critical conflicts. Fallback to lightweight reversible choices (e.g., provisional <5 MB page asset target). *Guard:* Never assume unapproved budgets/deadlines or override hard constraints.
- **R12 — Acceptance Criteria** (`RECOMMEND`)
  - *Collect:* Functional, visual, responsive, motion, performance, and build expectations.
  - *MVR / Defer:* `INITIAL` preliminary criteria recorded before Phase 01 completion (required sections, working CTA, desktop/mobile usability, asset loading, reduced-motion fallback, clean build); finalize measurable QA targets before Phase 06.

## 4. Authoritative Status & Maturity Definitions

**Status** and **Maturity** are tracked independently (`CLEAR` ≠ `CONFIRMED`; `CONFIRMED` ≠ `COMPLETE`; `PROPOSED` ≠ approved; `ASSUMED` ≠ user fact).

- **Statuses:** `MISSING` (unavailable) | `AMBIGUOUS` (unclear) | `CONFLICTING` (contradictory) | `PROPOSED` (agent recommendation awaiting approval) | `ASSUMED` (permitted reversible default) | `DELEGATED` (authorized within `delegated_scope`) | `DEFERRED` (postponed with `resolution_deadline` & `affected_phases`) | `CLEAR` (understood) | `CONFIRMED` (explicitly accepted by user) | `NOT_APPLICABLE` (irrelevant with rationale) | `SUPERSEDED` (historical only).
- **Maturities:** `NONE` (no usable direction) | `INITIAL` (satisfies initial phase milestone) | `COMPLETE` (satisfies final production milestone).

## 5. MVR Readiness Rules

- Phase 01 MVR requires `INITIAL` or `COMPLETE` maturity with non-empty values on **R01, R03, R04, R06, R09, R12**, zero `OPEN` blockers, zero `AMBIGUOUS`/`CONFLICTING` items, preserved `R11` hard constraints, valid `delegated_scope` on `DELEGATED` items, and valid `resolution_deadline` on `DEFERRED` items.
- Satisfying MVR unlocks user review (Step 07), **not** automatic Phase 02 execution; explicit user approval of the current revision is mandatory before `PASSED`.
