# Context Management

## 1. Scope

Manage context loading, reuse, persistence, and compression throughout the homepage workflow.

Apply global token optimization principles across all phases.
Use the loading rules below specifically for Phase 01.

## 2. Global Token Optimization Principles

| Principle               | Rule                                                                              |
| ----------------------- | --------------------------------------------------------------------------------- |
| Single Responsibility   | Each file owns one responsibility.                                                |
| Single Source of Truth  | Define each rule or decision in one authoritative location.                       |
| Progressive Disclosure  | Load instructions only when required.                                             |
| Selective Loading       | Read relevant files or sections instead of entire resources.                      |
| State-Driven Execution  | Continue from persisted state instead of reconstructing conversation history.     |
| Delta Processing        | Process changed information and affected dependencies only.                       |
| Context Compression     | Preserve essential decisions while removing redundant working context.            |
| Lazy Generation         | Generate artifacts only when required by the owning phase.                        |
| Deterministic Scripting | Delegate deterministic validation and state operations to scripts when available. |
| Instruction Compression | Prefer concise instructions, tables, and references over repeated explanations.   |

Never sacrifice requirement correctness, user constraints, approval integrity,
or critical dependencies to reduce token usage.

## 3. Context Sources

| Source                | Responsibility                                      |
| --------------------- | --------------------------------------------------- |
| Current user message  | Latest instructions and new information             |
| SKILL.md              | Global orchestration and phase routing              |
| workflow-state.json   | Phase status and execution position                 |
| interview-state.json  | Active requirements, decisions, and interview state |
| REQUIREMENTS.md       | Published human-readable requirement snapshot       |
| requirement-matrix.md | Requirement definitions and milestones              |
| Phase workflow        | Execution procedure                                 |
| Relevant references   | Task-specific rules and knowledge                   |

Persisted structured state is the canonical working context.
REQUIREMENTS.md is a generated snapshot, not an independent state store.

- Each mutable state field must have one canonical owner.
- Do not maintain independent copies of mutable state.
- Validate duplicated derived metadata against its canonical source.
- Follow state ownership defined by the canonical schema.
- Process user revisions through `change-management.md`.
- Never silently overwrite confirmed requirements.

## 4. Selective Resource Loading

Load only resources required by the current command or action.

| Action              | Required Context                                                      |
| ------------------- | --------------------------------------------------------------------- |
| STATUS              | Workflow state; relevant revision and blocker metadata                |
| SPECIFY             | Phase 01 workflow, requirement matrix, active project context         |
| RESUME              | Persisted state and unresolved action                                 |
| REVISE              | Affected requirements, change-management rules, relevant dependencies |
| ANSWER_QUESTIONS    | Pending questions, affected requirements, interview rules             |
| RESOLVE_BLOCKERS    | Blockers and relevant requirement definitions                         |
| REVIEW_REQUIREMENTS | Current requirements, review metadata, MVR gate                       |
| GENERATE_DOCUMENT   | Current requirements and output template                              |
| FINAL_VALIDATION    | Required artifacts, validation rules, and gate                        |

Loading rules:

- Load `context-management.md` when initializing or resuming.
- Reuse loaded context while its source remains unchanged.
- Reload affected resources when their revision, version, or content changes.
- Load individual requirement definitions when sufficient.
- Do not recursively load every referenced document.
- Inspect project files only when relevant to active decisions.
- Load templates only when generating their corresponding artifacts.
- Load production skills only when their owning phase requires them.
- Load additional dependencies when required for correctness or validation.

Follow `phase-01-specify.md` for command routing and execution order.

## 5. Active & Compressed Context

Maintain only the canonical working context necessary for the current step
or session handoff:

- Phase status, `pending_action`, `interview_round`, and revision/approval metadata.
- Active requirement IDs, values, sources, status, maturity, constraints, and assumptions.
- Delegated decision scope, deferred details, resolution deadlines, active blockers, and valid pending options.
- Relevant artifact paths, dependencies, and latest user input.

Exclude from active working context when no longer needed:

- Repeated explanations and intermediate reasoning.
- Resolved interview exchanges and superseded options.
- Redundant tool output, unrelated project files, and downstream instructions.

Safeguards:

- Do not reconstruct state from conversation history when valid persisted state exists.
- Do not duplicate canonical state into additional summary files.
- Retain historical decisions and source evidence in persisted records.
- Never delete source evidence or change history during compression.
- If compressed context conflicts with persisted state, restore the relevant canonical records.
- Preserve unprocessed user input until it has been committed or explicitly resolved.

## 6. Delta Context Loading

When new user input arrives:

- Identify affected requirement IDs using the latest input and current state.
- Load only relevant definitions and dependencies.
- Reuse valid pending options unless new information invalidates them.
- Expand context only when cross-requirement dependencies require it.
- Delegate delta calculation, revision increments, approval invalidation,
  and impact propagation to `change-management.md`.

Do not reload or regenerate unaffected requirements and artifacts.

## 7. Lazy Generation & Script Usage

During Phase 01, generate only requirement-related artifacts:

- `REQUIREMENTS.md`
- `interview-state.json`
- `workflow-state.json`

Do not generate final design systems, storyboards, 3D assets,
video assets, animation timelines, or implementation code during Phase 01.

Use deterministic scripts when available:

| Script                   | Responsibility                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------ |
| update-requirements.py   | Apply delta updates, manage revisions, and append change history                           |
| validate-requirements.py | Validate schema, revision alignment, artifact existence, and deterministic gate conditions |

Execution rules:

- Prefer documented script interfaces and compact execution results.
- Inspect script source only when its interface is undocumented,
  verification is necessary, or debugging/modification is required.
- Prefer output containing status, errors, affected IDs, and dependencies.
- Do not load full file dumps when targeted results are sufficient.
- Use manual fallback only when script execution is unavailable.
- Manual fallback must follow the same canonical schema and validation rules.
- Never bypass a failed validation by switching to manual execution.
- Resolve validation errors before continuing.
- Preserve semantic requirement evaluation and user approval checks.

## 8. Token Budget Management

- Avoid repeating the full requirement matrix.
- Avoid re-reading unchanged state within the same execution turn.
- Avoid reprinting complete requirement documents after minor updates.
- Do not regenerate summaries when canonical state is sufficient.
- Do not load full change history unless recovery, auditing,
  or impact analysis requires it.
- Prefer filtered state reads over full state dumps when supported.
- Prefer targeted file reads over broad directory scans.
- Keep user-facing summaries proportional to the current decision.
- Re-read resources when their source changes or context is incomplete.
- Preserve mandatory gate checks regardless of token budget.

If token telemetry is available, monitor input/output usage
and context growth per phase.

Do not claim measured token savings without actual telemetry.

Actual context eviction, conversation truncation, prompt caching,
and automatic compaction depend on Agent Harness capabilities.

## 9. Context Handoff & Recovery

Before waiting for user input, completing a phase, or transferring execution:

- Persist canonical state and relevant artifact references.
- Preserve unresolved decisions, pending questions, and `pending_action`.
- Preserve interview counters and revision/approval metadata.
- Verify state consistency before reporting successful persistence.

On resume:

- Restore persisted state.
- Verify current revision and resource freshness.
- Load only resources required by the pending action.
- Process new information as a delta.
- Recover missing context from verified sources only.

If state cannot be recovered reliably:

- Preserve recoverable state.
- Report the specific blocker.
- Follow workflow termination rules.

Never invent missing decisions, silently reset counters,
or restart the workflow automatically.
