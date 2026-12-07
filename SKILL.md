---
name: cinematic-homepage
description: >
  Design and implement cinematic storytelling homepages through phased
  requirement discovery, art direction, storyboard, asset production,
  frontend development, motion, and quality assurance. Use when the user
  requests a cinematic homepage, interactive 3D website, or invokes
  /specify, /design, /status, /resume, or /revise.
---

# Cinematic Homepage Studio

Transform user requirements into a production-ready cinematic homepage through a state-driven, context-efficient phased workflow.

## Command Routing

| Command | Action |
| :--- | :--- |
| `/status` | Fast-path: read `docs/homepage/workflow-state.json` and consult `interview-state.json` only for active Phase 01 details; report active phase, status, revision, `pending_action`, and open blockers. Never initialize or modify state, and do **not** load phase workflow files. STOP. |
| `/specify` | Start or continue Phase 01 requirement discovery (`workflows/phase-01-specify.md`). |
| `/design` or `/revise 02` | Start or revise Phase 02 using `workflows/phase-02-design.md`. Check the approved Phase 01 baseline first. |
| `/resume` | Restore persisted state and resume the active phase workflow. |
| `/revise` | Apply delta requirement changes via the active phase workflow and `references/shared/change-management.md`. |

## Phases

| Phase | Name | Status |
| :--- | :--- | :--- |
| 01 | Specify & Clarify | Available |
| 02 | Art Direction | Available |
| 03–08 | Storyboard → Assets → Video → Frontend → Motion → QA | Planned (Do not execute) |

## Phase 01 — Specify & Clarify

For a new homepage, `/specify`, requirement revisions, or a Phase 01 resume:

1. Resolve the project workspace (never store project artifacts inside this skill directory).
2. Read `workflows/phase-01-specify.md` (read `docs/homepage/interview-state.json` in parallel only on `/resume`, `/revise`, or if `docs/homepage/` already exists; inspect `package.json` only if tech stack `R10` is relevant), then follow its selective loading table and CLI reference.
3. Execute until Phase 01 reaches a `WAITING_USER`, `BLOCKED`, or `PASSED` termination point.

Project artifacts live exclusively under `docs/homepage/`:
- `interview-state.json` — canonical active requirement & interview state
- `workflow-state.json` — canonical phase routing state
- `change-history.jsonl` — append-only revision audit log
- `REQUIREMENTS.md` — rendered human-readable snapshot (`DRAFT` or `MVR_BASELINE`)

## Global Execution & Token Optimization Rules

- **State-Driven & Delta-Only:** Use `interview-state.json` for requirements and the Phase 02 artifact contract for design; never reconstruct state from chat history, regenerate unchanged artifacts, or load `change-history.jsonl` unless auditing/recovering.
- **Selective Loading:** Load only the single reference file needed for the current step; never preload all references or read Python script source code when CLI commands are documented in the workflow.
- **Requirement Integrity:** Preserve confirmed requirements and hard constraints unless explicitly revised by the user; never fabricate business facts, metrics, testimonials, or asset rights; never treat silence or unaccepted proposals as approval.
- **Progressive Resolution:** Ask only questions needed to unblock the current milestone; prefer reversible defaults for delegated decisions and record deadlines for deferred decisions.
- **Phase Isolation:** Do not invoke downstream production capabilities (Video Shotcraft, HyperFrames, GSAP, Blender MCP) during Phase 01, and never claim completion without deterministic validation evidence.
