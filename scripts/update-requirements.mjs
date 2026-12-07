#!/usr/bin/env node
/**
 * Deterministic state updater & Markdown renderer for Phase 01 (Node.js zero-dependency CLI).
 * Drop-in equivalent of update-requirements.py with identical flags & schema.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");
const DEFAULT_TEMPLATE = path.join(SKILL_ROOT, "templates", "interview-state.template.json");

const MATERIAL_CHANGE_TYPES = new Set([
  "ENRICHMENT",
  "REFINEMENT",
  "MATERIAL_CHANGE",
  "CONFLICT",
]);

const OPTIONAL_REQ_FIELDS = [
  "assumptions",
  "constraints",
  "rationale",
  "delegated_scope",
  "deferred",
];

const REQ_META = {
  R01: { title: "Project Overview", label: "Summary", phases: ["02", "03", "04", "05", "06", "07", "08"] },
  R02: { title: "Brand Identity", label: "Details", phases: ["02", "03", "04", "05", "06", "07", "08"] },
  R03: { title: "Target Audience", label: "Primary Audience", phases: ["02", "03", "04", "05", "06", "07", "08"] },
  R04: { title: "Business Objectives", label: "Objectives & CTA", phases: ["02", "03", "04", "05", "06", "07", "08"] },
  R05: { title: "Content Structure", label: "Sections & Scope", phases: ["03", "04", "05", "06", "07", "08"] },
  R06: { title: "Visual Direction", label: "Initial Direction", phases: ["02", "03", "04", "05", "06", "07", "08"] },
  R07: { title: "Storytelling", label: "Narrative Direction", phases: ["03", "04", "05", "06", "07", "08"] },
  R08: { title: "Motion & Interaction", label: "Motion Direction", phases: ["03", "04", "05", "06", "07", "08"] },
  R09: { title: "Asset Availability", label: "Inventory & Fallback Strategy", phases: ["02", "03", "04", "05", "06", "07", "08"] },
  R10: { title: "Technical Requirements", label: "Specifications", phases: ["02", "03", "04", "05", "06", "07", "08"] },
  R11: { title: "Constraints", label: "Hard & Soft Constraints", phases: ["01", "02", "03", "04", "05", "06", "07", "08"] },
  R12: { title: "Acceptance Criteria", label: "Criteria", phases: ["02", "03", "04", "05", "06", "07", "08"] },
};

const MVR_RULES = {
  R01: { statuses: new Set(["CLEAR", "CONFIRMED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R03: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R04: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R06: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R09: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R12: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
};

const nowIso = () => new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");
const loadJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const saveJson = (p, data) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n", "utf8");
};

function isNonEmpty(val) {
  if (val === null || val === undefined) return false;
  if (typeof val === "string") return val.trim().length > 0;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === "object") return Object.keys(val).length > 0;
  return true;
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function compactReqRecord(rec) {
  const cleaned = {
    status: rec.status ?? "MISSING",
    maturity: rec.maturity ?? "NONE",
    value: rec.value ?? null,
    source: rec.source ?? null,
  };
  for (const key of OPTIONAL_REQ_FIELDS) {
    if (isNonEmpty(rec[key])) cleaned[key] = rec[key];
  }
  if (rec.updated_at_revision) cleaned.updated_at_revision = rec.updated_at_revision;
  return cleaned;
}

function appendHistory(stateDir, entries) {
  if (!entries.length) return;
  fs.mkdirSync(stateDir, { recursive: true });
  const histPath = path.join(stateDir, "change-history.jsonl");
  const lines = entries.map((e) => JSON.stringify(e)).join("\n") + "\n";
  fs.appendFileSync(histPath, lines, "utf8");
}

function readHistory(stateDir, state) {
  const entries = Array.isArray(state.change_history) ? [...state.change_history] : [];
  const histPath = path.join(stateDir, "change-history.jsonl");
  if (fs.existsSync(histPath)) {
    for (const line of fs.readFileSync(histPath, "utf8").split(/\r?\n/)) {
      if (line.trim()) entries.push(JSON.parse(line));
    }
  }
  return entries;
}

function syncWorkflowState(workflowPath, state, nextPhase = null) {
  const wf = fs.existsSync(workflowPath)
    ? loadJson(workflowPath)
    : { schema_version: "1.1.0", active_phase: "01", next_available_phase: null, phases: {} };

  const phaseStatus = state.phase_status ?? "IN_PROGRESS";
  wf.active_phase = "01";
  if (nextPhase !== null && nextPhase !== undefined) {
    wf.next_available_phase = nextPhase;
  } else if (phaseStatus === "PASSED") {
    wf.next_available_phase = "02";
  }

  wf.phases = wf.phases || {};
  wf.phases["01"] = {
    name: "Specify & Clarify",
    status: phaseStatus,
    pending_action: state.pending_action ?? null,
    revision: state.revision ?? 0,
    published_revision: state.published_revision ?? null,
    approved_revision: state.review?.approved_revision ?? null,
    updated_at: state.timestamps?.updated_at ?? nowIso(),
  };
  saveJson(workflowPath, wf);
}

function getMvrErrors(state) {
  const errors = [];
  const reqs = state.requirements || {};
  for (const [rid, r] of Object.entries(reqs)) {
    if (r.status === "AMBIGUOUS" || r.status === "CONFLICTING") errors.push(`${rid}: unresolved status '${r.status}'`);
    if (r.status === "DELEGATED" && !isNonEmpty(r.delegated_scope)) errors.push(`${rid}: DELEGATED requires delegated_scope`);
    if (r.status === "DEFERRED" && !isNonEmpty(r.deferred?.resolution_deadline)) errors.push(`${rid}: DEFERRED requires deferred.resolution_deadline`);
  }
  for (const [rid, rule] of Object.entries(MVR_RULES)) {
    const r = reqs[rid] || {};
    if (!rule.statuses.has(r.status)) errors.push(`${rid}: status '${r.status}' fails MVR`);
    if (!rule.maturities.has(r.maturity)) errors.push(`${rid}: maturity '${r.maturity}' fails MVR`);
    if (!isNonEmpty(r.value)) errors.push(`${rid}: value empty`);
  }
  const openBlockers = (state.blockers || []).filter((b) => (b.status ?? "OPEN") === "OPEN");
  if (openBlockers.length) errors.push(`Open blockers: ${openBlockers.map((b) => b.blocker_id || b.requirement_id).join(", ")}`);
  (state.deferred_decisions || []).forEach((d, idx) => {
    if (!isNonEmpty(d.resolution_deadline)) errors.push(`deferred_decisions[${idx}] missing resolution_deadline`);
  });
  return errors;
}

const checkMvrReady = (state) => getMvrErrors(state).length === 0;

function fmtVal(val, fallback = "_Not yet specified_") {
  if (!isNonEmpty(val)) return fallback;
  if (typeof val === "string") return val.trim();
  if (Array.isArray(val)) return val.map(String).join("; ");
  if (typeof val === "object") {
    return Object.entries(val)
      .filter(([, v]) => isNonEmpty(v))
      .map(([k, v]) => `${k}: ${v}`)
      .join("; ");
  }
  return String(val);
}

const fmtCell = (val) => fmtVal(val, "-").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

function renderRequirementsDoc(stateDir, state) {
  const docPath = path.join(stateDir, "REQUIREMENTS.md");
  let customTail = "";
  if (fs.existsSync(docPath)) {
    const existing = fs.readFileSync(docPath, "utf8");
    const idx = existing.indexOf("<!-- CUSTOM_NOTES -->");
    if (idx !== -1) customTail = "\n" + existing.slice(idx).trim() + "\n";
  }

  const rev = state.revision ?? 0;
  const review = state.review || {};
  const reviewStatus = review.status ?? "NOT_STARTED";
  const approvedRev = review.approved_revision ?? null;
  const isBaseline =
    checkMvrReady(state) &&
    reviewStatus === "APPROVED" &&
    approvedRev !== null &&
    approvedRev === rev &&
    !(state.pending_questions || []).length;
  const docStatus = isBaseline ? "MVR_BASELINE" : "DRAFT";

  state.published_revision = rev;
  const ts = state.timestamps?.updated_at ?? nowIso();
  const reqs = state.requirements || {};

  const renderReqBlock = (rid) => {
    const r = reqs[rid] || {};
    const meta = REQ_META[rid];
    const lines = [
      `### ${rid} — ${meta.title}`,
      "",
      `- **Status / Maturity:** \`${r.status ?? "MISSING"}\` / \`${r.maturity ?? "NONE"}\``,
      `- **Source:** ${r.source || "N/A"}`,
      `- **${meta.label}:** ${fmtVal(r.value)}`,
    ];
    if (isNonEmpty(r.constraints)) lines.push(`- **Constraints:** ${fmtVal(r.constraints)}`);
    if (isNonEmpty(r.delegated_scope)) lines.push(`- **Delegated Scope:** ${fmtVal(r.delegated_scope)}`);
    return lines.join("\n");
  };

  const r12 = reqs.R12 || {};
  let r12Items = "- [ ] _Preliminary acceptance criteria pending_";
  if (Array.isArray(r12.value) && r12.value.length) {
    r12Items = r12.value.map((x) => `- [ ] ${x}`).join("\n");
  } else if (typeof r12.value === "string" && r12.value.trim()) {
    let parts = r12.value.split(/\r?\n/).map((s) => s.replace(/^[-*\s]+/, "").trim()).filter(Boolean);
    if (parts.length === 1 && parts[0].includes(";")) {
      parts = parts[0].split(";").map((s) => s.trim()).filter(Boolean);
    }
    r12Items = parts.map((p) => `- [ ] ${p}`).join("\n");
  }

  const propRows = [];
  const assumedRows = [];
  for (const rid of Object.keys(REQ_META)) {
    const r = reqs[rid] || {};
    if (r.status === "PROPOSED" || r.status === "DELEGATED" || isNonEmpty(r.delegated_scope)) {
      const scopeRat = [fmtVal(r.delegated_scope, ""), fmtVal(r.rationale, "")].filter(Boolean).join(" — ") || "Within Phase 01 MVR scope";
      propRows.push(`| ${rid} | ${fmtCell(r.value)} | \`${r.status}\` | ${fmtCell(scopeRat)} |`);
    }
    if (r.status === "ASSUMED" || isNonEmpty(r.assumptions)) {
      const aVal = isNonEmpty(r.assumptions) ? r.assumptions : r.value;
      assumedRows.push(`| ${rid} | ${fmtCell(aVal)} | ${fmtCell(r.rationale || "Reversible provisional default")} |`);
    }
  }

  const propTable =
    "| Requirement | Decision / Value | Authority | Scope & Rationale |\n| :---------- | :--------------- | :-------- | :---------------- |\n" +
    (propRows.length ? propRows.join("\n") : "| - | None | - | - |");
  const assumedTable =
    "| Requirement | Provisional Default | Rationale |\n| :---------- | :------------------ | :-------- |\n" +
    (assumedRows.length ? assumedRows.join("\n") : "| - | None | - |");

  const defRows = [];
  const seenDef = new Set();
  for (const d of state.deferred_decisions || []) {
    const rid = d.requirement_id || "-";
    const detail = d.detail || d.unresolved_detail || "Deferred detail";
    seenDef.add(`${rid}::${detail}`);
    const phases = Array.isArray(d.affected_phases) ? d.affected_phases.join(", ") : d.affected_phases || "-";
    defRows.push(`| ${rid} | ${fmtCell(detail)} | ${fmtCell(d.reason || "Scheduled for downstream phase")} | ${fmtCell(d.resolution_deadline)} | ${fmtCell(phases)} |`);
  }
  for (const [rid, r] of Object.entries(reqs)) {
    if (r.status === "DEFERRED" || isNonEmpty(r.deferred)) {
      const d = r.deferred || {};
      const detail = d.detail || d.unresolved_detail || r.value || "Deferred decision";
      if (!seenDef.has(`${rid}::${detail}`)) {
        const ph = d.affected_phases || REQ_META[rid].phases;
        defRows.push(`| ${rid} | ${fmtCell(detail)} | ${fmtCell(d.reason || "Scheduled milestone")} | ${fmtCell(d.resolution_deadline)} | ${fmtCell(Array.isArray(ph) ? ph.join(", ") : ph)} |`);
      }
    }
  }
  const defTable =
    "| Requirement | Unresolved Detail | Reason for Deferral | Resolve Before | Affected Phases |\n| :---------- | :---------------- | :------------------ | :------------- | :-------------- |\n" +
    (defRows.length ? defRows.join("\n") : "| - | None | - | - | - |");

  const openBlockers = (state.blockers || []).filter((b) => (b.status ?? "OPEN") === "OPEN");
  const blockerSection = openBlockers.length
    ? "| Blocker ID | Requirement | Blocking Reason | Target Phase |\n| :--------- | :---------- | :-------------- | :----------- |\n" +
      openBlockers
        .map((b, i) => `| ${fmtCell(b.blocker_id || `B${String(i + 1).padStart(2, "0")}`)} | ${fmtCell(b.requirement_id)} | ${fmtCell(b.reason)} | ${fmtCell(b.target_phase || "Phase 02")} |`)
        .join("\n")
    : "None.";

  const groupedHist = [];
  for (const h of readHistory(stateDir, state)) {
    const hRev = h.revision ?? rev;
    const hType = h.change_type || "UPDATE";
    const hReason = h.reason || "Requirement update";
    const last = groupedHist[groupedHist.length - 1];
    if (last && last.revision === hRev && last.change_type === hType && last.reason === hReason) {
      for (const rid of h.requirement_ids || []) {
        if (!last.rids.includes(rid)) last.rids.push(rid);
      }
      if (h.source && !last.sources.includes(h.source)) last.sources.push(h.source);
      if (h.timestamp) last.timestamp = h.timestamp;
    } else {
      groupedHist.push({
        revision: hRev,
        change_type: hType,
        reason: hReason,
        rids: [...(h.requirement_ids || [])],
        sources: h.source ? [h.source] : [],
        timestamp: h.timestamp || ts,
      });
    }
  }
  const histRows = groupedHist.slice(-15).map((g) => {
    const rids = g.rids.join(", ") || "-";
    const srcs = g.sources.join(", ") || "-";
    return `| ${g.revision} | \`${g.change_type}\` | ${rids} | ${fmtCell(g.reason)} | ${fmtCell(srcs)} | ${g.timestamp} |`;
  });
  const histTable =
    "| Revision | Change Type | Affected IDs | Summary | Source | Timestamp |\n| :------- | :---------- | :----------- | :------ | :----- | :-------- |\n" +
    (histRows.length ? histRows.join("\n") : `| ${rev} | \`INIT\` | R01–R12 | Initial baseline snapshot | system | ${ts} |`);

  const content =
    [
      "# Homepage Requirements Specification\n",
      `- **Document Status:** ${docStatus}`,
      `- **Revision:** ${rev}`,
      `- **Published Revision:** ${state.published_revision}`,
      `- **Approved Revision:** ${approvedRev !== null ? approvedRev : "null"}`,
      `- **Review Status:** ${reviewStatus}`,
      `- **Last Updated:** ${ts}\n`,
      "---\n",
      "## 1. Project Overview & Business Alignment\n",
      renderReqBlock("R01") + "\n",
      renderReqBlock("R03") + "\n",
      renderReqBlock("R04") + "\n",
      "---\n",
      "## 2. Brand & Visual Direction\n",
      renderReqBlock("R02") + "\n",
      renderReqBlock("R06") + "\n",
      "---\n",
      "## 3. Content, Storytelling & Motion\n",
      renderReqBlock("R05") + "\n",
      renderReqBlock("R07") + "\n",
      renderReqBlock("R08") + "\n",
      "---\n",
      "## 4. Assets, Technical Specs & Constraints\n",
      renderReqBlock("R09") + "\n",
      renderReqBlock("R10") + "\n",
      renderReqBlock("R11") + "\n",
      "---\n",
      "## 5. Acceptance Criteria (R12)\n",
      `- **Status / Maturity:** \`${r12.status ?? "MISSING"}\` / \`${r12.maturity ?? "NONE"}\``,
      `- **Source:** ${r12.source || "N/A"}`,
      r12Items + "\n",
      "---\n",
      "## 6. Proposals, Assumptions & Delegated Decisions\n",
      "### Accepted / Active Proposals & Delegated Decisions\n",
      propTable + "\n",
      "### Explicit Assumptions (`ASSUMED`)\n",
      assumedTable + "\n",
      "---\n",
      "## 7. Deferred Decisions & Resolution Deadlines\n",
      defTable + "\n",
      "---\n",
      "## 8. Unresolved Blockers\n",
      blockerSection + "\n",
      "---\n",
      "## 9. Confirmation & Change History\n",
      histTable,
    ]
      .join("\n")
      .trimEnd() +
    "\n" +
    customTail;

  fs.mkdirSync(path.dirname(docPath), { recursive: true });
  fs.writeFileSync(docPath, content, "utf8");
  return docStatus;
}

function initState(templatePath, stateDir, force = false) {
  const interviewPath = path.join(stateDir, "interview-state.json");
  const workflowPath = path.join(stateDir, "workflow-state.json");
  const historyPath = path.join(stateDir, "change-history.jsonl");

  if (fs.existsSync(interviewPath) && !force) {
    throw new Error(`${interviewPath} already exists. Pass --force to overwrite.`);
  }

  const ts = nowIso();
  const state = loadJson(templatePath);
  state.phase_status = "IN_PROGRESS";
  state.pending_action = null;
  state.revision = 0;
  state.published_revision = null;
  state.interview_round = 0;
  const compactReqs = {};
  for (const [rid, rec] of Object.entries(state.requirements || {})) {
    compactReqs[rid] = compactReqRecord(rec);
  }
  state.requirements = compactReqs;
  delete state.change_history;
  state.review = {
    status: "NOT_STARTED",
    reviewed_revision: null,
    approved_revision: null,
    approved_at: null,
  };
  state.timestamps = { created_at: ts, updated_at: ts };

  if (force && fs.existsSync(historyPath)) fs.unlinkSync(historyPath);

  saveJson(interviewPath, state);
  syncWorkflowState(workflowPath, state, null);
  return { ok: true, action: "init", revision: 0, phase_status: "IN_PROGRESS" };
}

function getGateBErrors(stateDir, state) {
  const errors = getMvrErrors(state);
  if ((state.pending_questions || []).length) errors.push(`Pending questions: ${state.pending_questions.length}`);
  const proposed = Object.entries(state.requirements || {}).filter(([, r]) => r.status === "PROPOSED").map(([id]) => id);
  if (proposed.length) errors.push(`Unconfirmed PROPOSED: ${proposed.join(", ")}`);
  const rev = state.revision;
  const review = state.review || {};
  if (review.status !== "APPROVED") errors.push(`review.status is '${review.status}', expected 'APPROVED'`);
  if (review.approved_revision === null || review.approved_revision !== rev) errors.push(`approved_revision (${review.approved_revision}) != revision (${rev})`);
  if (state.published_revision === null || state.published_revision !== rev) errors.push(`published_revision (${state.published_revision}) != revision (${rev})`);
  const docPath = path.join(stateDir, "REQUIREMENTS.md");
  if (!fs.existsSync(docPath)) errors.push("Missing REQUIREMENTS.md");
  else {
    const txt = fs.readFileSync(docPath, "utf8");
    if (!txt.includes("MVR_BASELINE")) errors.push("REQUIREMENTS.md missing MVR_BASELINE");
    if (!txt.includes(`**Revision:** ${rev}`)) errors.push(`REQUIREMENTS.md revision header != ${rev}`);
  }
  return errors;
}

function applyUpdate(stateDir, payload = {}, opts = {}) {
  const {
    approve = false,
    renderDoc = false,
    ensureInit = false,
    autoReviewMvr = false,
    markPassed = false,
    templatePath = DEFAULT_TEMPLATE,
  } = opts;

  const interviewPath = path.join(stateDir, "interview-state.json");
  const workflowPath = path.join(stateDir, "workflow-state.json");
  if (!fs.existsSync(interviewPath)) {
    if (ensureInit) initState(templatePath, stateDir, false);
    else throw new Error(`State file not found: ${interviewPath}`);
  }

  const state = loadJson(interviewPath);
  const ts = nowIso();
  const affectedIds = [];
  const historyToAppend = [];

  const doApprove = approve || Boolean(payload.approve);
  const doRender = renderDoc || Boolean(payload.render_doc);
  const reqUpdates = payload.requirements || {};
  const defaultChangeType = doApprove && !payload.change_type ? "APPROVAL" : "ENRICHMENT";
  const changeType = payload.change_type || defaultChangeType;
  const changeReason = payload.reason || (doApprove ? "User approval" : "Requirement update");
  let materialChanged = Boolean(payload.bump_revision);

  const pendingEntries = [];
  for (const [rid, patch] of Object.entries(reqUpdates)) {
    if (!state.requirements?.[rid]) throw new Error(`Unknown requirement ID: ${rid}`);
    const current = state.requirements[rid];
    const prevValue = current.value ?? null;
    const newValue = patch.value !== undefined ? patch.value : prevValue;
    const newStatus = patch.status !== undefined ? patch.status : current.status;
    const newMaturity = patch.maturity !== undefined ? patch.maturity : current.maturity;

    const semanticallyChanged =
      !deepEqual(newValue, prevValue) ||
      newStatus !== current.status ||
      newMaturity !== current.maturity;

    if (semanticallyChanged && MATERIAL_CHANGE_TYPES.has(changeType)) {
      materialChanged = true;
    }
    affectedIds.push(rid);
    pendingEntries.push({
      rid,
      previous_value: prevValue,
      new_value: newValue,
      source: patch.source || current.source,
      semantically_changed: semanticallyChanged,
    });
  }

  if (materialChanged) {
    state.revision = Number(state.revision || 0) + 1;
    state.review = state.review || {};
    if (state.review.status === "APPROVED" && !doApprove) {
      historyToAppend.push({
        revision: state.revision,
        requirement_ids: affectedIds,
        change_type: "APPROVAL_INVALIDATED",
        previous_value: { approved_revision: state.review.approved_revision },
        new_value: { status: "NEEDS_REVIEW" },
        source: "system",
        reason: changeReason,
        timestamp: ts,
      });
      state.review.status = "NEEDS_REVIEW";
      state.review.approved_revision = null;
      state.review.approved_at = null;
    }
  }

  const currentRev = state.revision;
  for (const entry of pendingEntries) {
    const rid = entry.rid;
    const merged = { ...state.requirements[rid], ...reqUpdates[rid] };
    if (entry.semantically_changed) {
      merged.updated_at_revision = currentRev;
      historyToAppend.push({
        revision: currentRev,
        requirement_ids: [rid],
        change_type: changeType,
        previous_value: entry.previous_value,
        new_value: entry.new_value,
        source: entry.source,
        reason: changeReason,
        affected_phases: REQ_META[rid].phases,
        timestamp: ts,
      });
    }
    state.requirements[rid] = compactReqRecord(merged);
  }

  if (payload.increment_round) state.interview_round = Number(state.interview_round || 0) + 1;
  if (payload.issue_attempts) {
    state.budget = state.budget || {};
    state.budget.issue_attempts = { ...(state.budget.issue_attempts || {}), ...payload.issue_attempts };
  }
  if (payload.pending_questions !== undefined) {
    state.pending_questions = payload.pending_questions;
  } else if (Array.isArray(payload.remove_question_ids)) {
    const rm = new Set(payload.remove_question_ids);
    state.pending_questions = (state.pending_questions || []).filter((q) => !rm.has(q.question_id));
  }
  if (payload.deferred_decisions !== undefined) state.deferred_decisions = payload.deferred_decisions;
  if (payload.blockers !== undefined) state.blockers = payload.blockers;
  if (payload.review) {
    state.review = { ...(state.review || {}), ...payload.review };
    if (payload.review.status === "APPROVED" && !payload.review.approved_at) {
      state.review.approved_at = ts;
    }
  }

  if (doApprove) {
    const promoted = [];
    for (const [rid, rec] of Object.entries(state.requirements || {})) {
      if (rec.status === "PROPOSED" && isNonEmpty(rec.value)) {
        rec.status = "CONFIRMED";
        state.requirements[rid] = compactReqRecord(rec);
        promoted.push(rid);
      }
    }
    if (promoted.length) {
      for (const p of promoted) if (!affectedIds.includes(p)) affectedIds.push(p);
      historyToAppend.push({
        revision: currentRev,
        requirement_ids: promoted,
        change_type: "APPROVAL",
        previous_value: "PROPOSED",
        new_value: "CONFIRMED",
        source: "user_approval",
        reason: "Proposals accepted during baseline review",
        timestamp: ts,
      });
    }
    state.review = state.review || {};
    state.review.status = "APPROVED";
    state.review.reviewed_revision = currentRev;
    state.review.approved_revision = currentRev;
    state.review.approved_at = ts;
    if (!("pending_action" in payload)) state.pending_action = null;
    if (!("phase_status" in payload)) state.phase_status = "IN_PROGRESS";
  }

  if ("published_revision" in payload) state.published_revision = payload.published_revision;
  if ("pending_action" in payload) state.pending_action = payload.pending_action;
  if ("phase_status" in payload) state.phase_status = payload.phase_status;

  delete state.change_history;
  state.timestamps = { ...(state.timestamps || {}), updated_at: ts };
  appendHistory(stateDir, historyToAppend);

  let mvrErrors = null;
  if (autoReviewMvr) {
    mvrErrors = getMvrErrors(state);
    if (
      mvrErrors.length === 0 &&
      !(state.pending_questions || []).length &&
      state.review?.status !== "APPROVED" &&
      !doApprove
    ) {
      state.review = state.review || {};
      state.review.status = "PENDING_APPROVAL";
      state.review.reviewed_revision = state.revision;
      state.pending_action = "REVIEW_REQUIREMENTS";
      state.phase_status = "WAITING_USER";
    }
  }

  let docStatus = null;
  if (doRender) docStatus = renderRequirementsDoc(stateDir, state);

  let gateErrors = null;
  if (markPassed) {
    gateErrors = getGateBErrors(stateDir, state);
    if (gateErrors.length === 0) {
      state.phase_status = "PASSED";
      state.pending_action = null;
    }
  }

  saveJson(interviewPath, state);
  syncWorkflowState(workflowPath, state, payload.next_available_phase);

  if (markPassed && gateErrors.length > 0) {
    const err = new Error(`Final Gate B failed: ${gateErrors.join("; ")}`);
    err.gateErrors = gateErrors;
    throw err;
  }

  const res = {
    ok: true,
    revision: state.revision,
    published_revision: state.published_revision,
    approved_revision: state.review?.approved_revision ?? null,
    interview_round: state.interview_round,
    phase_status: state.phase_status,
    pending_action: state.pending_action,
    review_status: state.review?.status ?? null,
    affected_ids: affectedIds,
  };
  if (docStatus) res.document_status = docStatus;
  if (autoReviewMvr) {
    res.mvr_ready = mvrErrors.length === 0;
    if (mvrErrors.length) res.mvr_errors = mvrErrors;
  }
  if (markPassed) {
    res.gate_b_valid = true;
    res.next_available_phase = "02";
  }
  return res;
}

function parseArgs(argv) {
  const args = {
    stateDir: "docs/homepage",
    template: DEFAULT_TEMPLATE,
    init: false,
    force: false,
    ensureInit: false,
    approve: false,
    renderDoc: false,
    autoReviewMvr: false,
    markPassed: false,
    payload: null,
    payloadFile: null,
    payloadStdin: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--state-dir") args.stateDir = argv[++i];
    else if (a === "--template") args.template = argv[++i];
    else if (a === "--init") args.init = true;
    else if (a === "--force") args.force = true;
    else if (a === "--ensure-init") args.ensureInit = true;
    else if (a === "--approve") args.approve = true;
    else if (a === "--render-doc") args.renderDoc = true;
    else if (a === "--auto-review-mvr") args.autoReviewMvr = true;
    else if (a === "--mark-passed") args.markPassed = true;
    else if (a === "--payload") args.payload = argv[++i];
    else if (a === "--payload-file") args.payloadFile = argv[++i];
    else if (a === "--payload-stdin") args.payloadStdin = true;
  }
  return args;
}

try {
  const args = parseArgs(process.argv);
  let result;
  if (args.init) {
    result = initState(args.template, args.stateDir, args.force);
  } else {
    let payload = {};
    if (args.payloadFile) payload = loadJson(args.payloadFile);
    else if (args.payloadStdin) payload = JSON.parse(fs.readFileSync(0, "utf8"));
    else if (args.payload) payload = JSON.parse(args.payload);
    else if (!args.approve && !args.renderDoc && !args.markPassed) {
      throw new Error("Provide --init, --payload, --payload-file, --payload-stdin, --approve, --render-doc, or --mark-passed.");
    }
    result = applyUpdate(args.stateDir, payload, {
      approve: args.approve,
      renderDoc: args.renderDoc,
      ensureInit: args.ensureInit,
      autoReviewMvr: args.autoReviewMvr,
      markPassed: args.markPassed,
      templatePath: args.template,
    });
  }
  console.log(JSON.stringify(result));
  process.exit(0);
} catch (err) {
  const out = { ok: false, error: err.message || String(err) };
  if (err.gateErrors) out.errors = err.gateErrors;
  console.log(JSON.stringify(out));
  process.exit(1);
}
