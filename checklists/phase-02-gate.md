# Phase 02 — Quality Gate

## 1. Entry & Revision Integrity

- [ ] Phase 01 is `PASSED` with a valid approved requirements baseline.
- [ ] Phase 02 references the current requirements revision.
- [ ] Current design artifacts match their recorded dependency revisions.
- [ ] Explicit user approval references the current design revision.

## 2. Decision Readiness

- [ ] All `D01–D08` satisfy `COMPLETE` maturity and their matrix completion criteria.
- [ ] Required decisions are resolved with valid values and canonical references.
- [ ] Delegated decisions are materialized within valid `delegated_scope`.
- [ ] Zero `OPEN` blockers or unresolved `AMBIGUOUS` / `CONFLICTING` decisions.
- [ ] No required parent D-ID remains `DEFERRED`.
- [ ] Deferred details have valid deadlines, dependencies, and applicable fallbacks; none block Phase 03.
- [ ] Confirmed hard constraints remain satisfied.

## 3. Artifacts & Visual Quality

- [ ] Required canonical artifacts exist and use permitted formats.
- [ ] Design tokens are complete; required computable contrast pairs pass.
- [ ] Desktop/mobile wireframes preserve required content, section identity, hierarchy, CTA, and responsive intent.
- [ ] Hero and key-section styleframes reference distinct valid sections and reflect resolved design decisions.
- [ ] Motion direction and reduced-motion/media fallbacks are documented.
- [ ] Placeholder content and capability assumptions are explicitly identified.
- [ ] Required visual inspections are completed without unresolved blocking defects.

## 4. Deterministic Validation

- [ ] `scripts/validate-design.mjs` executed successfully for the current revision.
- [ ] Zero deterministic validation errors.
- [ ] Required checks unsupported by the script have equivalent verified evidence.
- [ ] No unexecuted mandatory check is marked as passed.

## 5. Gate Result

Set `PASSED` only when all mandatory checks are satisfied. Publish the approved revision and synchronize workflow state.

Otherwise persist unresolved checks, blockers, and the next action; use `WAITING_USER`, `BLOCKED`, or `NEEDS_REVIEW` as appropriate.

Do not unlock Phase 03 before Phase 02 passes this gate.
