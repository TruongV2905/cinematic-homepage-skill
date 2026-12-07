#!/usr/bin/env python3
"""Deterministic state updater & Markdown renderer for Phase 01."""

import argparse
import copy
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_TEMPLATE = SKILL_ROOT / "templates" / "interview-state.template.json"

MATERIAL_CHANGE_TYPES = {
    "ENRICHMENT",
    "REFINEMENT",
    "MATERIAL_CHANGE",
    "CONFLICT",
}

OPTIONAL_REQ_FIELDS = (
    "assumptions",
    "constraints",
    "rationale",
    "delegated_scope",
    "deferred",
)

REQ_META = {
    "R01": {"title": "Project Overview", "label": "Summary", "phases": ["02", "03", "04", "05", "06", "07", "08"]},
    "R02": {"title": "Brand Identity", "label": "Details", "phases": ["02", "03", "04", "05", "06", "07", "08"]},
    "R03": {"title": "Target Audience", "label": "Primary Audience", "phases": ["02", "03", "04", "05", "06", "07", "08"]},
    "R04": {"title": "Business Objectives", "label": "Objectives & CTA", "phases": ["02", "03", "04", "05", "06", "07", "08"]},
    "R05": {"title": "Content Structure", "label": "Sections & Scope", "phases": ["03", "04", "05", "06", "07", "08"]},
    "R06": {"title": "Visual Direction", "label": "Initial Direction", "phases": ["02", "03", "04", "05", "06", "07", "08"]},
    "R07": {"title": "Storytelling", "label": "Narrative Direction", "phases": ["03", "04", "05", "06", "07", "08"]},
    "R08": {"title": "Motion & Interaction", "label": "Motion Direction", "phases": ["03", "04", "05", "06", "07", "08"]},
    "R09": {"title": "Asset Availability", "label": "Inventory & Fallback Strategy", "phases": ["02", "03", "04", "05", "06", "07", "08"]},
    "R10": {"title": "Technical Requirements", "label": "Specifications", "phases": ["02", "03", "04", "05", "06", "07", "08"]},
    "R11": {"title": "Constraints", "label": "Hard & Soft Constraints", "phases": ["01", "02", "03", "04", "05", "06", "07", "08"]},
    "R12": {"title": "Acceptance Criteria", "label": "Criteria", "phases": ["02", "03", "04", "05", "06", "07", "08"]},
}

MVR_RULES = {
    "R01": {"statuses": {"CLEAR", "CONFIRMED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
    "R03": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
    "R04": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
    "R06": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
    "R09": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
    "R12": {"statuses": {"CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"}, "maturities": {"INITIAL", "COMPLETE"}},
}


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def is_non_empty(value) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, dict)):
        return len(value) > 0
    return True


def append_history(state_dir: Path, entries: list[dict]) -> None:
    if not entries:
        return
    history_path = state_dir / "change-history.jsonl"
    history_path.parent.mkdir(parents=True, exist_ok=True)
    with history_path.open("a", encoding="utf-8") as f:
        for entry in entries:
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def read_history(state_dir: Path, state: dict) -> list[dict]:
    entries = list(state.get("change_history", []))
    history_path = state_dir / "change-history.jsonl"
    if history_path.exists():
        for line in history_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line:
                entries.append(json.loads(line))
    return entries


def compact_req_record(record: dict) -> dict:
    """Keep requirement state sparse by dropping empty optional keys and static metadata."""
    cleaned = {
        "status": record.get("status", "MISSING"),
        "maturity": record.get("maturity", "NONE"),
        "value": record.get("value"),
        "source": record.get("source"),
    }
    for key in OPTIONAL_REQ_FIELDS:
        val = record.get(key)
        if is_non_empty(val):
            cleaned[key] = val
    if record.get("updated_at_revision"):
        cleaned["updated_at_revision"] = record["updated_at_revision"]
    return cleaned


def sync_workflow_state(workflow_path: Path, state: dict, next_phase: str | None = None) -> None:
    if workflow_path.exists():
        wf = load_json(workflow_path)
    else:
        wf = {
            "schema_version": "1.1.0",
            "active_phase": "01",
            "next_available_phase": None,
            "phases": {},
        }

    phase_status = state.get("phase_status", "IN_PROGRESS")
    wf["active_phase"] = "01"
    if next_phase is not None:
        wf["next_available_phase"] = next_phase
    elif phase_status == "PASSED":
        wf["next_available_phase"] = "02"

    wf.setdefault("phases", {})["01"] = {
        "name": "Specify & Clarify",
        "status": phase_status,
        "pending_action": state.get("pending_action"),
        "revision": state.get("revision"),
        "published_revision": state.get("published_revision"),
        "approved_revision": state.get("review", {}).get("approved_revision"),
        "updated_at": state.get("timestamps", {}).get("updated_at", now_iso()),
    }
    save_json(workflow_path, wf)


def get_mvr_errors(state: dict) -> list[str]:
    errors: list[str] = []
    reqs = state.get("requirements", {})
    for rid, r in reqs.items():
        if r.get("status") in {"AMBIGUOUS", "CONFLICTING"}:
            errors.append(f"{rid}: unresolved status '{r.get('status')}'")
        if r.get("status") == "DELEGATED" and not is_non_empty(r.get("delegated_scope")):
            errors.append(f"{rid}: DELEGATED requires delegated_scope")
        if r.get("status") == "DEFERRED" and not is_non_empty((r.get("deferred") or {}).get("resolution_deadline")):
            errors.append(f"{rid}: DEFERRED requires deferred.resolution_deadline")
    for rid, rule in MVR_RULES.items():
        r = reqs.get(rid, {})
        if r.get("status") not in rule["statuses"]:
            errors.append(f"{rid}: status '{r.get('status')}' fails MVR")
        if r.get("maturity") not in rule["maturities"]:
            errors.append(f"{rid}: maturity '{r.get('maturity')}' fails MVR")
        if not is_non_empty(r.get("value")):
            errors.append(f"{rid}: value empty")
    open_blockers = [b for b in state.get("blockers", []) if b.get("status", "OPEN") == "OPEN"]
    if open_blockers:
        errors.append(f"Open blockers: {[b.get('blocker_id') or b.get('requirement_id') for b in open_blockers]}")
    for idx, item in enumerate(state.get("deferred_decisions", [])):
        if not is_non_empty(item.get("resolution_deadline")):
            errors.append(f"deferred_decisions[{idx}] missing resolution_deadline")
    return errors


def check_mvr_ready(state: dict) -> bool:
    return len(get_mvr_errors(state)) == 0


def get_gate_b_errors(state_dir: Path, state: dict) -> list[str]:
    errors = get_mvr_errors(state)
    if state.get("pending_questions"):
        errors.append(f"Pending questions: {len(state['pending_questions'])}")
    proposed = [rid for rid, r in state.get("requirements", {}).items() if r.get("status") == "PROPOSED"]
    if proposed:
        errors.append(f"Unconfirmed PROPOSED: {', '.join(proposed)}")
    rev = state.get("revision")
    review = state.get("review", {})
    if review.get("status") != "APPROVED":
        errors.append(f"review.status is '{review.get('status')}', expected 'APPROVED'")
    if review.get("approved_revision") is None or review.get("approved_revision") != rev:
        errors.append(f"approved_revision ({review.get('approved_revision')}) != revision ({rev})")
    if state.get("published_revision") is None or state.get("published_revision") != rev:
        errors.append(f"published_revision ({state.get('published_revision')}) != revision ({rev})")
    doc_path = state_dir / "REQUIREMENTS.md"
    if not doc_path.exists():
        errors.append("Missing REQUIREMENTS.md")
    else:
        txt = doc_path.read_text(encoding="utf-8")
        if "MVR_BASELINE" not in txt:
            errors.append("REQUIREMENTS.md missing MVR_BASELINE")
        if f"**Revision:** {rev}" not in txt:
            errors.append(f"REQUIREMENTS.md revision header != {rev}")
    return errors


def fmt_val(val, fallback: str = "_Not yet specified_") -> str:
    if not is_non_empty(val):
        return fallback
    if isinstance(val, str):
        return val.strip()
    if isinstance(val, list):
        return "; ".join(str(x) for x in val)
    if isinstance(val, dict):
        return "; ".join(f"{k}: {v}" for k, v in val.items() if is_non_empty(v))
    return str(val)


def fmt_cell(val) -> str:
    text = fmt_val(val, "-")
    return text.replace("|", "\\|").replace("\n", " ")


def render_requirements_doc(state_dir: Path, state: dict) -> str:
    doc_path = state_dir / "REQUIREMENTS.md"
    custom_tail = ""
    if doc_path.exists():
        existing = doc_path.read_text(encoding="utf-8")
        marker = "<!-- CUSTOM_NOTES -->"
        if marker in existing:
            custom_tail = "\n" + existing[existing.index(marker):].strip() + "\n"

    rev = state.get("revision", 0)
    review = state.get("review", {})
    review_status = review.get("status", "NOT_STARTED")
    approved_rev = review.get("approved_revision")
    is_baseline = (
        check_mvr_ready(state)
        and review_status == "APPROVED"
        and approved_rev is not None
        and approved_rev == rev
        and not state.get("pending_questions")
    )
    doc_status = "MVR_BASELINE" if is_baseline else "DRAFT"

    state["published_revision"] = rev
    pub_rev = state["published_revision"]
    ts = state.get("timestamps", {}).get("updated_at") or now_iso()
    reqs = state.get("requirements", {})

    def render_req_block(rid: str) -> str:
        r = reqs.get(rid, {})
        meta = REQ_META[rid]
        lines = [
            f"### {rid} — {meta['title']}",
            "",
            f"- **Status / Maturity:** `{r.get('status', 'MISSING')}` / `{r.get('maturity', 'NONE')}`",
            f"- **Source:** {r.get('source') or 'N/A'}",
            f"- **{meta['label']}:** {fmt_val(r.get('value'))}",
        ]
        if is_non_empty(r.get("constraints")):
            lines.append(f"- **Constraints:** {fmt_val(r.get('constraints'))}")
        if is_non_empty(r.get("delegated_scope")):
            lines.append(f"- **Delegated Scope:** {fmt_val(r.get('delegated_scope'))}")
        return "\n".join(lines)

    r12 = reqs.get("R12", {})
    r12_val = r12.get("value")
    if isinstance(r12_val, list) and r12_val:
        r12_items = "\n".join(f"- [ ] {item}" for item in r12_val)
    elif isinstance(r12_val, str) and r12_val.strip():
        parts = [ln.strip("-* \t") for ln in r12_val.splitlines() if ln.strip()]
        if len(parts) == 1 and ";" in parts[0]:
            parts = [p.strip() for p in parts[0].split(";") if p.strip()]
        r12_items = "\n".join(f"- [ ] {p}" for p in parts)
    else:
        r12_items = "- [ ] _Preliminary acceptance criteria pending_"

    # Section 6: Proposals, Delegations & Assumptions
    prop_rows = []
    assumed_rows = []
    for rid in REQ_META:
        r = reqs.get(rid, {})
        st = r.get("status")
        if st in {"PROPOSED", "DELEGATED"} or is_non_empty(r.get("delegated_scope")):
            scope_rat = " — ".join(
                x for x in [fmt_val(r.get("delegated_scope"), ""), fmt_val(r.get("rationale"), "")] if x
            ) or "Within Phase 01 MVR scope"
            prop_rows.append(f"| {rid} | {fmt_cell(r.get('value'))} | `{st}` | {fmt_cell(scope_rat)} |")
        if st == "ASSUMED" or is_non_empty(r.get("assumptions")):
            assumption_val = r.get("assumptions") if is_non_empty(r.get("assumptions")) else r.get("value")
            assumed_rows.append(
                f"| {rid} | {fmt_cell(assumption_val)} | {fmt_cell(r.get('rationale') or 'Reversible provisional default')} |"
            )

    prop_table = (
        "| Requirement | Decision / Value | Authority | Scope & Rationale |\n"
        "| :---------- | :--------------- | :-------- | :---------------- |\n"
        + ("\n".join(prop_rows) if prop_rows else "| - | None | - | - |")
    )
    assumed_table = (
        "| Requirement | Provisional Default | Rationale |\n"
        "| :---------- | :------------------ | :-------- |\n"
        + ("\n".join(assumed_rows) if assumed_rows else "| - | None | - |")
    )

    # Section 7: Deferred Decisions
    def_rows = []
    seen_def = set()
    for d in state.get("deferred_decisions", []):
        rid = d.get("requirement_id", "-")
        detail = d.get("detail") or d.get("unresolved_detail") or "Deferred detail"
        seen_def.add((rid, detail))
        phases = ", ".join(d.get("affected_phases", [])) if isinstance(d.get("affected_phases"), list) else (d.get("affected_phases") or "-")
        def_rows.append(
            f"| {rid} | {fmt_cell(detail)} | {fmt_cell(d.get('reason') or 'Scheduled for downstream phase')} | {fmt_cell(d.get('resolution_deadline'))} | {fmt_cell(phases)} |"
        )
    for rid, r in reqs.items():
        d_obj = r.get("deferred")
        if r.get("status") == "DEFERRED" or is_non_empty(d_obj):
            d_obj = d_obj or {}
            detail = d_obj.get("detail") or d_obj.get("unresolved_detail") or r.get("value") or "Deferred decision"
            if (rid, detail) not in seen_def:
                phases = d_obj.get("affected_phases") or REQ_META[rid]["phases"]
                phases_str = ", ".join(phases) if isinstance(phases, list) else str(phases)
                def_rows.append(
                    f"| {rid} | {fmt_cell(detail)} | {fmt_cell(d_obj.get('reason') or 'Scheduled milestone')} | {fmt_cell(d_obj.get('resolution_deadline'))} | {fmt_cell(phases_str)} |"
                )

    def_table = (
        "| Requirement | Unresolved Detail | Reason for Deferral | Resolve Before | Affected Phases |\n"
        "| :---------- | :---------------- | :------------------ | :------------- | :-------------- |\n"
        + ("\n".join(def_rows) if def_rows else "| - | None | - | - | - |")
    )

    # Section 8: Open Blockers
    open_blockers = [b for b in state.get("blockers", []) if b.get("status", "OPEN") == "OPEN"]
    if not open_blockers:
        blocker_section = "None."
    else:
        b_rows = [
            f"| {fmt_cell(b.get('blocker_id') or f'B{i+1:02d}')} | {fmt_cell(b.get('requirement_id'))} | {fmt_cell(b.get('reason'))} | {fmt_cell(b.get('target_phase') or 'Phase 02')} |"
            for i, b in enumerate(open_blockers)
        ]
        blocker_section = (
            "| Blocker ID | Requirement | Blocking Reason | Target Phase |\n"
            "| :--------- | :---------- | :-------------- | :----------- |\n"
            + "\n".join(b_rows)
        )

    # Section 9: Compact Change History (group same-batch rows, last 15 batches)
    grouped_hist: list[dict] = []
    for h in read_history(state_dir, state):
        h_rev = h.get("revision", rev)
        h_type = h.get("change_type", "UPDATE")
        h_reason = h.get("reason") or "Requirement update"
        if (
            grouped_hist
            and grouped_hist[-1]["revision"] == h_rev
            and grouped_hist[-1]["change_type"] == h_type
            and grouped_hist[-1]["reason"] == h_reason
        ):
            g = grouped_hist[-1]
            for rid in h.get("requirement_ids", []):
                if rid not in g["rids"]:
                    g["rids"].append(rid)
            src = h.get("source")
            if src and src not in g["sources"]:
                g["sources"].append(src)
            if h.get("timestamp"):
                g["timestamp"] = h["timestamp"]
        else:
            grouped_hist.append(
                {
                    "revision": h_rev,
                    "change_type": h_type,
                    "reason": h_reason,
                    "rids": list(h.get("requirement_ids", [])),
                    "sources": [h["source"]] if h.get("source") else [],
                    "timestamp": h.get("timestamp", ts),
                }
            )
    hist_rows = []
    for g in grouped_hist[-15:]:
        rids = ", ".join(g["rids"]) or "-"
        srcs = ", ".join(g["sources"]) or "-"
        hist_rows.append(
            f"| {g['revision']} | `{g['change_type']}` | {rids} | {fmt_cell(g['reason'])} | {fmt_cell(srcs)} | {g['timestamp']} |"
        )
    hist_table = (
        "| Revision | Change Type | Affected IDs | Summary | Source | Timestamp |\n"
        "| :------- | :---------- | :----------- | :------ | :----- | :-------- |\n"
        + ("\n".join(hist_rows) if hist_rows else f"| {rev} | `INIT` | R01–R12 | Initial baseline snapshot | system | {ts} |")
    )

    sections = [
        "# Homepage Requirements Specification\n",
        f"- **Document Status:** {doc_status}",
        f"- **Revision:** {rev}",
        f"- **Published Revision:** {pub_rev}",
        f"- **Approved Revision:** {approved_rev if approved_rev is not None else 'null'}",
        f"- **Review Status:** {review_status}",
        f"- **Last Updated:** {ts}\n",
        "---\n",
        "## 1. Project Overview & Business Alignment\n",
        render_req_block("R01") + "\n",
        render_req_block("R03") + "\n",
        render_req_block("R04") + "\n",
        "---\n",
        "## 2. Brand & Visual Direction\n",
        render_req_block("R02") + "\n",
        render_req_block("R06") + "\n",
        "---\n",
        "## 3. Content, Storytelling & Motion\n",
        render_req_block("R05") + "\n",
        render_req_block("R07") + "\n",
        render_req_block("R08") + "\n",
        "---\n",
        "## 4. Assets, Technical Specs & Constraints\n",
        render_req_block("R09") + "\n",
        render_req_block("R10") + "\n",
        render_req_block("R11") + "\n",
        "---\n",
        "## 5. Acceptance Criteria (R12)\n",
        f"- **Status / Maturity:** `{r12.get('status', 'MISSING')}` / `{r12.get('maturity', 'NONE')}`",
        f"- **Source:** {r12.get('source') or 'N/A'}",
        r12_items + "\n",
        "---\n",
        "## 6. Proposals, Assumptions & Delegated Decisions\n",
        "### Accepted / Active Proposals & Delegated Decisions\n",
        prop_table + "\n",
        "### Explicit Assumptions (`ASSUMED`)\n",
        assumed_table + "\n",
        "---\n",
        "## 7. Deferred Decisions & Resolution Deadlines\n",
        def_table + "\n",
        "---\n",
        "## 8. Unresolved Blockers\n",
        blocker_section + "\n",
        "---\n",
        "## 9. Confirmation & Change History\n",
        hist_table,
    ]
    content = "\n".join(sections).rstrip() + "\n" + custom_tail
    doc_path.parent.mkdir(parents=True, exist_ok=True)
    doc_path.write_text(content, encoding="utf-8")
    return doc_status


def init_state(template_path: Path, state_dir: Path, force: bool = False) -> dict:
    interview_path = state_dir / "interview-state.json"
    workflow_path = state_dir / "workflow-state.json"
    history_path = state_dir / "change-history.jsonl"

    if interview_path.exists() and not force:
        raise FileExistsError(
            f"{interview_path.as_posix()} already exists. Pass --force to overwrite."
        )

    ts = now_iso()
    state = load_json(template_path)
    state["phase_status"] = "IN_PROGRESS"
    state["pending_action"] = None
    state["revision"] = 0
    state["published_revision"] = None
    state["interview_round"] = 0
    state["requirements"] = {
        rid: compact_req_record(rec) for rid, rec in state.get("requirements", {}).items()
    }
    state.pop("change_history", None)
    state["review"] = {
        "status": "NOT_STARTED",
        "reviewed_revision": None,
        "approved_revision": None,
        "approved_at": None,
    }
    state["timestamps"] = {"created_at": ts, "updated_at": ts}

    if force and history_path.exists():
        history_path.unlink()

    save_json(interview_path, state)
    sync_workflow_state(workflow_path, state, next_phase=None)
    return {
        "ok": True,
        "action": "init",
        "revision": 0,
        "phase_status": "IN_PROGRESS",
    }


def apply_update(
    state_dir: Path,
    payload: dict | None = None,
    approve: bool = False,
    render_doc: bool = False,
    ensure_init: bool = False,
    auto_review_mvr: bool = False,
    mark_passed: bool = False,
    template_path: Path = DEFAULT_TEMPLATE,
) -> dict:
    payload = payload or {}
    interview_path = state_dir / "interview-state.json"
    workflow_path = state_dir / "workflow-state.json"

    if not interview_path.exists():
        if ensure_init:
            init_state(template_path, state_dir, force=False)
        else:
            raise FileNotFoundError(f"State file not found: {interview_path.as_posix()}")

    state = load_json(interview_path)
    ts = now_iso()
    affected_ids: list[str] = []
    history_to_append: list[dict] = []

    do_approve = approve or bool(payload.get("approve", False))
    do_render = render_doc or bool(payload.get("render_doc", False))

    req_updates: dict = payload.get("requirements", {})
    default_change_type = "APPROVAL" if (do_approve and "change_type" not in payload) else "ENRICHMENT"
    change_type: str = payload.get("change_type", default_change_type)
    change_reason: str = payload.get("reason", "User approval" if do_approve else "Requirement update")
    material_changed = bool(payload.get("bump_revision", False))

    pending_entries = []
    for rid, patch in req_updates.items():
        if rid not in state.get("requirements", {}):
            raise KeyError(f"Unknown requirement ID: {rid}")
        current = state["requirements"][rid]
        prev_value = copy.deepcopy(current.get("value"))
        prev_status = current.get("status")
        prev_maturity = current.get("maturity")

        new_value = patch.get("value", prev_value)
        new_status = patch.get("status", prev_status)
        new_maturity = patch.get("maturity", prev_maturity)

        semantically_changed = (
            new_value != prev_value
            or new_status != prev_status
            or new_maturity != prev_maturity
        )
        if semantically_changed and change_type in MATERIAL_CHANGE_TYPES:
            material_changed = True

        affected_ids.append(rid)
        pending_entries.append(
            {
                "rid": rid,
                "previous_value": prev_value,
                "new_value": new_value,
                "source": patch.get("source") or current.get("source"),
                "semantically_changed": semantically_changed,
            }
        )

    if material_changed:
        state["revision"] = int(state.get("revision", 0)) + 1
        review = state.setdefault("review", {})
        if review.get("status") == "APPROVED" and not do_approve:
            history_to_append.append(
                {
                    "revision": state["revision"],
                    "requirement_ids": affected_ids,
                    "change_type": "APPROVAL_INVALIDATED",
                    "previous_value": {"approved_revision": review.get("approved_revision")},
                    "new_value": {"status": "NEEDS_REVIEW"},
                    "source": "system",
                    "reason": change_reason,
                    "timestamp": ts,
                }
            )
            review["status"] = "NEEDS_REVIEW"
            review["approved_revision"] = None
            review["approved_at"] = None

    current_rev = state["revision"]

    for entry in pending_entries:
        rid = entry["rid"]
        merged = dict(state["requirements"][rid])
        merged.update(req_updates[rid])
        if entry["semantically_changed"]:
            merged["updated_at_revision"] = current_rev
            history_to_append.append(
                {
                    "revision": current_rev,
                    "requirement_ids": [rid],
                    "change_type": change_type,
                    "previous_value": entry["previous_value"],
                    "new_value": entry["new_value"],
                    "source": entry["source"],
                    "reason": change_reason,
                    "affected_phases": REQ_META[rid]["phases"],
                    "timestamp": ts,
                }
            )
        state["requirements"][rid] = compact_req_record(merged)

    # Optional state-level mutations
    if payload.get("increment_round"):
        state["interview_round"] = int(state.get("interview_round", 0)) + 1

    if "issue_attempts" in payload:
        state.setdefault("budget", {}).setdefault("issue_attempts", {}).update(payload["issue_attempts"])

    if "pending_questions" in payload:
        state["pending_questions"] = payload["pending_questions"]
    elif "remove_question_ids" in payload:
        remove_ids = set(payload["remove_question_ids"])
        state["pending_questions"] = [
            q for q in state.get("pending_questions", []) if q.get("question_id") not in remove_ids
        ]

    if "deferred_decisions" in payload:
        state["deferred_decisions"] = payload["deferred_decisions"]

    if "blockers" in payload:
        state["blockers"] = payload["blockers"]

    if "review" in payload:
        review = state.setdefault("review", {})
        review.update(payload["review"])
        if payload["review"].get("status") == "APPROVED" and not payload["review"].get("approved_at"):
            review["approved_at"] = ts

    # Deterministic --approve handling (promotes PROPOSED -> CONFIRMED without revision drift)
    if do_approve:
        promoted = []
        for rid, rec in state.get("requirements", {}).items():
            if rec.get("status") == "PROPOSED" and is_non_empty(rec.get("value")):
                rec["status"] = "CONFIRMED"
                state["requirements"][rid] = compact_req_record(rec)
                promoted.append(rid)
        if promoted:
            affected_ids.extend(x for x in promoted if x not in affected_ids)
            history_to_append.append(
                {
                    "revision": current_rev,
                    "requirement_ids": promoted,
                    "change_type": "APPROVAL",
                    "previous_value": "PROPOSED",
                    "new_value": "CONFIRMED",
                    "source": "user_approval",
                    "reason": "Proposals accepted during baseline review",
                    "timestamp": ts,
                }
            )
        review = state.setdefault("review", {})
        review["status"] = "APPROVED"
        review["reviewed_revision"] = current_rev
        review["approved_revision"] = current_rev
        review["approved_at"] = ts
        if "pending_action" not in payload:
            state["pending_action"] = None
        if "phase_status" not in payload:
            state["phase_status"] = "IN_PROGRESS"

    if "published_revision" in payload:
        state["published_revision"] = payload["published_revision"]

    if "pending_action" in payload:
        state["pending_action"] = payload["pending_action"]

    if "phase_status" in payload:
        state["phase_status"] = payload["phase_status"]

    state.pop("change_history", None)
    state.setdefault("timestamps", {})["updated_at"] = ts
    append_history(state_dir, history_to_append)

    mvr_errors: list[str] | None = None
    if auto_review_mvr:
        mvr_errors = get_mvr_errors(state)
        if (
            len(mvr_errors) == 0
            and not state.get("pending_questions")
            and state.get("review", {}).get("status") != "APPROVED"
            and not do_approve
        ):
            review = state.setdefault("review", {})
            review["status"] = "PENDING_APPROVAL"
            review["reviewed_revision"] = state["revision"]
            state["pending_action"] = "REVIEW_REQUIREMENTS"
            state["phase_status"] = "WAITING_USER"

    doc_status = None
    if do_render:
        doc_status = render_requirements_doc(state_dir, state)

    gate_errors: list[str] | None = None
    if mark_passed:
        gate_errors = get_gate_b_errors(state_dir, state)
        if len(gate_errors) == 0:
            state["phase_status"] = "PASSED"
            state["pending_action"] = None

    save_json(interview_path, state)
    sync_workflow_state(workflow_path, state, next_phase=payload.get("next_available_phase"))

    if mark_passed and gate_errors:
        raise RuntimeError(f"Final Gate B failed: {'; '.join(gate_errors)}")

    res = {
        "ok": True,
        "revision": state["revision"],
        "published_revision": state.get("published_revision"),
        "approved_revision": state.get("review", {}).get("approved_revision"),
        "interview_round": state.get("interview_round"),
        "phase_status": state.get("phase_status"),
        "pending_action": state.get("pending_action"),
        "review_status": state.get("review", {}).get("status"),
        "affected_ids": affected_ids,
    }
    if doc_status:
        res["document_status"] = doc_status
    if auto_review_mvr and mvr_errors is not None:
        res["mvr_ready"] = len(mvr_errors) == 0
        if mvr_errors:
            res["mvr_errors"] = mvr_errors
    if mark_passed:
        res["gate_b_valid"] = True
        res["next_available_phase"] = "02"
    return res


def main() -> None:
    parser = argparse.ArgumentParser(description="Initialize, update, approve, or render Phase 01 requirements.")
    parser.add_argument("--state-dir", type=Path, default=Path("docs/homepage"))
    parser.add_argument("--init", action="store_true", help="Initialize state files from template")
    parser.add_argument("--ensure-init", action="store_true", help="Auto-init state if absent before applying delta")
    parser.add_argument("--template", type=Path, default=DEFAULT_TEMPLATE)
    parser.add_argument("--force", action="store_true", help="Overwrite existing state on --init")
    parser.add_argument("--payload", type=str, help="JSON string with delta updates")
    parser.add_argument("--payload-file", type=Path, help="Path to JSON file with delta updates")
    parser.add_argument("--payload-stdin", action="store_true", help="Read JSON delta payload from stdin")
    parser.add_argument("--approve", action="store_true", help="Approve current revision and confirm proposals")
    parser.add_argument("--render-doc", action="store_true", help="Deterministically render REQUIREMENTS.md")
    parser.add_argument("--auto-review-mvr", action="store_true", help="Check MVR and transition to PENDING_APPROVAL if ready")
    parser.add_argument("--mark-passed", action="store_true", help="Run Gate B and mark Phase 01 PASSED atomically")
    args = parser.parse_args()

    try:
        if args.init:
            result = init_state(args.template, args.state_dir, force=args.force)
        else:
            payload = None
            if args.payload_file:
                payload = load_json(args.payload_file)
            elif args.payload_stdin:
                payload = json.loads(sys.stdin.read())
            elif args.payload:
                payload = json.loads(args.payload)
            elif not (args.approve or args.render_doc or args.mark_passed):
                raise ValueError("Provide --init, --payload, --payload-file, --payload-stdin, --approve, --render-doc, or --mark-passed.")
            result = apply_update(
                args.state_dir,
                payload=payload,
                approve=args.approve,
                render_doc=args.render_doc,
                ensure_init=args.ensure_init,
                auto_review_mvr=args.auto_review_mvr,
                mark_passed=args.mark_passed,
                template_path=args.template,
            )

        print(json.dumps(result, ensure_ascii=False))
        sys.exit(0)
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        sys.exit(1)


if __name__ == "__main__":
    main()
