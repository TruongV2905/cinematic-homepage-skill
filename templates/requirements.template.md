# Homepage Requirements Specification

> Rendered automatically via `node "<skill>/scripts/update-requirements.mjs" --state-dir docs/homepage --render-doc` (or `.py`). Load this template manually only if CLI execution is unavailable. Any notes placed below `<!-- CUSTOM_NOTES -->` at the end of `REQUIREMENTS.md` are preserved across re-renders.

- **Document Status:** {{DRAFT | MVR_BASELINE}}
- **Revision:** {{revision}}
- **Published Revision:** {{published_revision}}
- **Approved Revision:** {{approved_revision | null}}
- **Review Status:** {{NOT_STARTED | PENDING_APPROVAL | APPROVED | NEEDS_REVIEW}}
- **Last Updated:** {{ISO_TIMESTAMP}}

---

## 1. Project Overview & Business Alignment
- **R01 — Project Overview** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Summary}}
- **R03 — Target Audience** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Primary Audience}}
- **R04 — Business Objectives** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Objectives & CTA}}

## 2. Brand & Visual Direction
- **R02 — Brand Identity** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Details}}
- **R06 — Visual Direction** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Initial Direction}}

## 3. Content, Storytelling & Motion
- **R05 — Content Structure** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Sections & Scope}}
- **R07 — Storytelling** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Narrative Direction}}
- **R08 — Motion & Interaction** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Motion Direction}}

## 4. Assets, Technical Specs & Constraints
- **R09 — Asset Availability** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Inventory & Fallback Strategy}}
- **R10 — Technical Requirements** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Specifications}}
- **R11 — Constraints** (`{{status}}` / `{{maturity}}`, Source: {{source}}): {{Hard & Soft Constraints}}

## 5. Acceptance Criteria (R12)
- **Status / Maturity:** `{{status}}` / `{{maturity}}` (Source: {{source}})
- [ ] {{Criterion 1}}

## 6. Proposals, Assumptions & Delegated Decisions
| Requirement | Decision / Value | Authority | Scope & Rationale |
| :--- | :--- | :--- | :--- |
| {{Rxx}} | {{Value}} | `{{PROPOSED/DELEGATED}}` | {{Scope & rationale}} |

| Requirement | Provisional Default | Rationale |
| :--- | :--- | :--- |
| {{Rxx}} | {{Assumption}} | {{Why reversible}} |

## 7. Deferred Decisions & Resolution Deadlines
| Requirement | Unresolved Detail | Reason for Deferral | Resolve Before | Affected Phases |
| :--- | :--- | :--- | :--- | :--- |
| {{Rxx}} | {{Detail}} | {{Reason}} | {{Phase XX}} | {{02–08}} |

## 8. Unresolved Blockers
`None.` _(or table of open blockers when `DRAFT`)_

## 9. Confirmation & Change History
| Revision | Change Type | Affected IDs | Summary | Source | Timestamp |
| :--- | :--- | :--- | :--- | :--- | :--- |
| {{rev}} | `{{type}}` | {{Rxx}} | {{Summary}} | {{source}} | {{timestamp}} |
