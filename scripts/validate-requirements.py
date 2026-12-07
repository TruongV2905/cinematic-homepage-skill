#!/usr/bin/env python3
"""Deterministic validator for Phase 01 state, artifacts, and MVR/completion gates."""

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ALLOWED_PHASE_STATUS = {
    "PENDING",
    "IN_PROGRESS",
    "WAITING_USER",
    "PASSED",
    "NEEDS_REVIEW",
    "BLOCKED",
    "SKIPPED",
}
ALLOWED_PENDING_ACTIONS = {
    None,
    "ANSWER_QUESTIONS",
    "RESOLVE_BLOCKERS",
    "REVIEW_REQUIREMENTS",
}
ALLOWED_REVIEW_STATUS = {
    "NOT_STARTED",
    "PENDING_APPROVAL",
    "APPROVED",
    "NEEDS_REVIEW",
}
ALLOWED_REQ_STATUS = {
    "MISSING",
    "AMBIGUOUS",
    "CONFLICTING",
    "PROPOSED",
    "ASSUMED",
    "DELEGATED",
    "DEFERRED",
    "CLEAR",
    "CONFIRMED",
    "NOT_APPLICABLE",
    "SUPERSEDED",
}
ALLOWED_MATURITY = {"NONE", "INITIAL", "COMPLETE"}
REQUIRED_IDS = [f"R{i:02d}" for i in range(1, 13)]


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def load_json(path: Path, errors: list[str]) -> dict | None:
    if not path.exists():
        errors.append(f"Missing required file: {path.as_posix()}")
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        errors.append(f"Invalid JSON in {path.as_posix()}: {exc}")
        return None


def save_json(path: Path, data: dict) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def is_non_empty(value) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, dict)):
        return len(value) > 0
    return True


def validate(state_dir: Path, mode: str, mark_passed: bool = False) -> dict:
    errors: list[str] = []
    warnings: list[str] = []

    interview_path = state_dir / "interview-state.json"
    workflow_path = state_dir / "workflow-state.json"
    doc_path = state_dir / "REQUIREMENTS.md"

    state = load_json(interview_path, errors)
    workflow = load_json(workflow_path, errors)

    if state is None:
        return {"valid": False, "mode": mode, "errors": errors, "warnings": warnings}

    phase_status = state.get("phase_status")
    pending_action = state.get("pending_action")
    revision = state.get("revision")
    published_revision = state.get("published_revision")
    interview_round = state.get("interview_round")

    if phase_status not in ALLOWED_PHASE_STATUS:
        errors.append(f"Invalid phase_status: {phase_status}")
    if pending_action not in ALLOWED_PENDING_ACTIONS:
        errors.append(f"Invalid pending_action: {pending_action}")
    if not isinstance(revision, int) or revision < 0:
        errors.append(f"Invalid revision: {revision}")
    if not isinstance(interview_round, int) or interview_round < 0:
        errors.append(f"Invalid interview_round: {interview_round}")

    if phase_status == "WAITING_USER" and pending_action is None:
        errors.append("Routing invariant violated: WAITING_USER requires a non-null pending_action.")
    if phase_status == "PASSED" and pending_action is not None:
        errors.append("Routing invariant violated: PASSED requires pending_action to be null.")

    if workflow is not None:
        wf_phase_01 = workflow.get("phases", {}).get("01", workflow)
        wf_status = wf_phase_01.get("phase_status") or wf_phase_01.get("status")
        if wf_status and wf_status != phase_status:
            errors.append(
                f"State mismatch: interview-state phase_status ({phase_status}) != workflow-state ({wf_status})"
            )

    review = state.get("review", {})
    review_status = review.get("status")
    reviewed_revision = review.get("reviewed_revision", state.get("reviewed_revision"))
    approved_revision = review.get("approved_revision", state.get("approved_revision"))

    if review_status not in ALLOWED_REVIEW_STATUS:
        errors.append(f"Invalid review.status: {review_status}")

    # Gate A — Requirements schema & MVR checks
    reqs = state.get("requirements", {})
    for rid in REQUIRED_IDS:
        if rid not in reqs:
            errors.append(f"Missing requirement entry: {rid}")
            continue
        r = reqs[rid]
        r_status = r.get("status")
        r_maturity = r.get("maturity")
        if r_status not in ALLOWED_REQ_STATUS:
            errors.append(f"{rid}: invalid status '{r_status}'")
        if r_maturity not in ALLOWED_MATURITY:
            errors.append(f"{rid}: invalid maturity '{r_maturity}'")
        if r_status in {"AMBIGUOUS", "CONFLICTING"}:
            errors.append(f"{rid}: unresolved status '{r_status}'")
        if r_status == "DELEGATED" and not is_non_empty(r.get("delegated_scope")):
            errors.append(f"{rid}: DELEGATED status requires delegated_scope")
        if r_status == "DEFERRED":
            deferred_info = r.get("deferred") or {}
            if not is_non_empty(deferred_info.get("resolution_deadline")):
                errors.append(f"{rid}: DEFERRED status requires deferred.resolution_deadline")

    mvr_rules = {
        "R01": {"statuses": {"CLEAR", "CONFIRMED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
        "R03": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
        "R04": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
        "R06": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
        "R09": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
        "R12": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
    }

    for rid, rule in mvr_rules.items():
        r = reqs.get(rid)
        if not r:
            continue
        if r.get("status") not in rule["statuses"]:
            errors.append(f"{rid}: status '{r.get('status')}' does not satisfy MVR gate")
        if r.get("maturity") not in rule["maturities"]:
            errors.append(f"{rid}: maturity '{r.get('maturity')}' does not satisfy MVR gate")
        if not is_non_empty(r.get("value")):
            errors.append(f"{rid}: value must be non-empty to satisfy MVR gate")

    open_blockers = [b for b in state.get("blockers", []) if b.get("status", "OPEN") == "OPEN"]
    if open_blockers:
        errors.append(f"Open blockers remain: {[b.get('blocker_id') or b.get('requirement_id') for b in open_blockers]}")

    for idx, item in enumerate(state.get("deferred_decisions", [])):
        if not is_non_empty(item.get("resolution_deadline")):
            errors.append(f"deferred_decisions[{idx}] ({item.get('requirement_id')}): missing resolution_deadline")

    # Gate B — Final Completion Gate checks
    if mode == "final":
        if state.get("pending_questions"):
            errors.append(f"Pending questions remain unanswered: {len(state['pending_questions'])}")

        unaccepted_proposals = [rid for rid, r in reqs.items() if r.get("status") == "PROPOSED"]
        if unaccepted_proposals:
            errors.append(f"Unconfirmed PROPOSED requirements remain before PASSED: {unaccepted_proposals}")

        if review_status != "APPROVED":
            errors.append(f"Final gate requires review.status == 'APPROVED' (got '{review_status}')")

        if approved_revision is None or revision != approved_revision:
            errors.append(f"Revision mismatch: revision ({revision}) != approved_revision ({approved_revision})")

        if published_revision is None or revision != published_revision:
            errors.append(f"Publish mismatch: revision ({revision}) != published_revision ({published_revision})")

        if reviewed_revision is not None and reviewed_revision != approved_revision:
            errors.append(f"Stale review: reviewed_revision ({reviewed_revision}) != approved_revision ({approved_revision})")

        if not doc_path.exists():
            errors.append(f"Missing requirement document: {doc_path.as_posix()}")
        else:
            doc_text = doc_path.read_text(encoding="utf-8")
            if "MVR_BASELINE" not in doc_text:
                errors.append("REQUIREMENTS.md must be marked MVR_BASELINE before Phase 01 completion")
            if f"**Revision:** {revision}" not in doc_text:
                errors.append(f"REQUIREMENTS.md revision header does not match state revision ({revision})")

        if len(errors) == 0 and mark_passed:
            ts = now_iso()
            state["phase_status"] = "PASSED"
            state["pending_action"] = None
            state.setdefault("timestamps", {})["updated_at"] = ts
            save_json(interview_path, state)
            if workflow is not None:
                workflow["active_phase"] = "01"
                workflow["next_available_phase"] = "02"
                workflow.setdefault("phases", {}).setdefault("01", {}).update(
                    {
                        "status": "PASSED",
                        "pending_action": None,
                        "revision": revision,
                        "published_revision": published_revision,
                        "approved_revision": approved_revision,
                        "updated_at": ts,
                    }
                )
                save_json(workflow_path, workflow)
            phase_status = "PASSED"

    res = {
        "valid": len(errors) == 0,
        "mode": mode,
        "revision": revision,
        "phase_status": phase_status,
        "review_status": review_status,
        "errors": errors,
    }
    if warnings:
        res["warnings"] = warnings
    if phase_status == "PASSED":
        res["next_available_phase"] = "02"
    return res


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate Phase 01 state and gate conditions.")
    parser.add_argument("--state-dir", type=Path, default=Path("docs/homepage"))
    parser.add_argument("--mode", choices=["mvr", "final"], default="final")
    parser.add_argument(
        "--mark-passed",
        action="store_true",
        help="When --mode final passes, atomically mark Phase 01 PASSED and unlock Phase 02",
    )
    args = parser.parse_args()

    result = validate(args.state_dir, args.mode, mark_passed=args.mark_passed)
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(0 if result["valid"] else 1)


if __name__ == "__main__":
    main()
