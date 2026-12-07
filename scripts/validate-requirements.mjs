#!/usr/bin/env node
/**
 * Deterministic validator for Phase 01 state, artifacts, and MVR/completion gates (Node.js zero-dependency CLI).
 * Drop-in equivalent of validate-requirements.py with identical flags & output schema.
 */
import fs from "node:fs";
import path from "node:path";

const ALLOWED_PHASE_STATUS = new Set([
  "PENDING",
  "IN_PROGRESS",
  "WAITING_USER",
  "PASSED",
  "NEEDS_REVIEW",
  "BLOCKED",
  "SKIPPED",
]);
const ALLOWED_PENDING_ACTIONS = new Set([
  null,
  "ANSWER_QUESTIONS",
  "RESOLVE_BLOCKERS",
  "REVIEW_REQUIREMENTS",
]);
const ALLOWED_REVIEW_STATUS = new Set([
  "NOT_STARTED",
  "PENDING_APPROVAL",
  "APPROVED",
  "NEEDS_REVIEW",
]);
const ALLOWED_REQ_STATUS = new Set([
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
]);
const ALLOWED_MATURITY = new Set(["NONE", "INITIAL", "COMPLETE"]);
const REQUIRED_IDS = Array.from({ length: 12 }, (_, i) => `R${String(i + 1).padStart(2, "0")}`);

const MVR_RULES = {
  R01: { statuses: new Set(["CLEAR", "CONFIRMED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R03: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R04: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R06: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R09: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
  R12: { statuses: new Set(["CLEAR", "CONFIRMED", "PROPOSED", "ASSUMED", "DELEGATED"]), maturities: new Set(["INITIAL", "COMPLETE"]) },
};

const nowIso = () => new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");

function loadJson(filePath, errors) {
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing required file: ${filePath.replace(/\\/g, "/")}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    errors.push(`Invalid JSON in ${filePath.replace(/\\/g, "/")}: ${err.message}`);
    return null;
  }
}

const saveJson = (p, data) => fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n", "utf8");

function isNonEmpty(val) {
  if (val === null || val === undefined) return false;
  if (typeof val === "string") return val.trim().length > 0;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === "object") return Object.keys(val).length > 0;
  return true;
}

function validate(stateDir, mode, markPassed = false) {
  const errors = [];
  const warnings = [];

  const interviewPath = path.join(stateDir, "interview-state.json");
  const workflowPath = path.join(stateDir, "workflow-state.json");
  const docPath = path.join(stateDir, "REQUIREMENTS.md");

  const state = loadJson(interviewPath, errors);
  const workflow = loadJson(workflowPath, errors);

  if (!state) return { valid: false, mode, errors, warnings };

  let phaseStatus = state.phase_status;
  const pendingAction = state.pending_action ?? null;
  const revision = state.revision;
  const publishedRevision = state.published_revision ?? null;
  const interviewRound = state.interview_round;

  if (!ALLOWED_PHASE_STATUS.has(phaseStatus)) errors.push(`Invalid phase_status: ${phaseStatus}`);
  if (!ALLOWED_PENDING_ACTIONS.has(pendingAction)) errors.push(`Invalid pending_action: ${pendingAction}`);
  if (!Number.isInteger(revision) || revision < 0) errors.push(`Invalid revision: ${revision}`);
  if (!Number.isInteger(interviewRound) || interviewRound < 0) errors.push(`Invalid interview_round: ${interviewRound}`);

  if (phaseStatus === "WAITING_USER" && pendingAction === null) {
    errors.push("Routing invariant violated: WAITING_USER requires a non-null pending_action.");
  }
  if (phaseStatus === "PASSED" && pendingAction !== null) {
    errors.push("Routing invariant violated: PASSED requires pending_action to be null.");
  }

  if (workflow) {
    const wf01 = workflow.phases?.["01"] || workflow;
    const wfStatus = wf01.phase_status || wf01.status;
    if (wfStatus && wfStatus !== phaseStatus) {
      errors.push(`State mismatch: interview-state phase_status (${phaseStatus}) != workflow-state (${wfStatus})`);
    }
  }

  const review = state.review || {};
  const reviewStatus = review.status;
  const reviewedRevision = review.reviewed_revision ?? state.reviewed_revision ?? null;
  const approvedRevision = review.approved_revision ?? state.approved_revision ?? null;

  if (!ALLOWED_REVIEW_STATUS.has(reviewStatus)) errors.push(`Invalid review.status: ${reviewStatus}`);

  // Gate A — MVR checks
  const reqs = state.requirements || {};
  for (const rid of REQUIRED_IDS) {
    if (!reqs[rid]) {
      errors.push(`Missing requirement entry: ${rid}`);
      continue;
    }
    const r = reqs[rid];
    if (!ALLOWED_REQ_STATUS.has(r.status)) errors.push(`${rid}: invalid status '${r.status}'`);
    if (!ALLOWED_MATURITY.has(r.maturity)) errors.push(`${rid}: invalid maturity '${r.maturity}'`);
    if (r.status === "AMBIGUOUS" || r.status === "CONFLICTING") errors.push(`${rid}: unresolved status '${r.status}'`);
    if (r.status === "DELEGATED" && !isNonEmpty(r.delegated_scope)) errors.push(`${rid}: DELEGATED status requires delegated_scope`);
    if (r.status === "DEFERRED" && !isNonEmpty(r.deferred?.resolution_deadline)) {
      errors.push(`${rid}: DEFERRED status requires deferred.resolution_deadline`);
    }
  }

  for (const [rid, rule] of Object.entries(MVR_RULES)) {
    const r = reqs[rid];
    if (!r) continue;
    if (!rule.statuses.has(r.status)) errors.push(`${rid}: status '${r.status}' does not satisfy MVR gate`);
    if (!rule.maturities.has(r.maturity)) errors.push(`${rid}: maturity '${r.maturity}' does not satisfy MVR gate`);
    if (!isNonEmpty(r.value)) errors.push(`${rid}: value must be non-empty to satisfy MVR gate`);
  }

  const openBlockers = (state.blockers || []).filter((b) => (b.status ?? "OPEN") === "OPEN");
  if (openBlockers.length) {
    errors.push(`Open blockers remain: ${JSON.stringify(openBlockers.map((b) => b.blocker_id || b.requirement_id))}`);
  }

  (state.deferred_decisions || []).forEach((item, idx) => {
    if (!isNonEmpty(item.resolution_deadline)) {
      errors.push(`deferred_decisions[${idx}] (${item.requirement_id}): missing resolution_deadline`);
    }
  });

  // Gate B — Final Completion checks
  if (mode === "final") {
    if ((state.pending_questions || []).length) {
      errors.push(`Pending questions remain unanswered: ${state.pending_questions.length}`);
    }
    const unaccepted = Object.entries(reqs)
      .filter(([, r]) => r.status === "PROPOSED")
      .map(([rid]) => rid);
    if (unaccepted.length) {
      errors.push(`Unconfirmed PROPOSED requirements remain before PASSED: ${JSON.stringify(unaccepted)}`);
    }
    if (reviewStatus !== "APPROVED") {
      errors.push(`Final gate requires review.status == 'APPROVED' (got '${reviewStatus}')`);
    }
    if (approvedRevision === null || revision !== approvedRevision) {
      errors.push(`Revision mismatch: revision (${revision}) != approved_revision (${approvedRevision})`);
    }
    if (publishedRevision === null || revision !== publishedRevision) {
      errors.push(`Publish mismatch: revision (${revision}) != published_revision (${publishedRevision})`);
    }
    if (reviewedRevision !== null && reviewedRevision !== approvedRevision) {
      errors.push(`Stale review: reviewed_revision (${reviewedRevision}) != approved_revision (${approvedRevision})`);
    }
    if (!fs.existsSync(docPath)) {
      errors.push(`Missing requirement document: ${docPath.replace(/\\/g, "/")}`);
    } else {
      const docText = fs.readFileSync(docPath, "utf8");
      if (!docText.includes("MVR_BASELINE")) {
        errors.push("REQUIREMENTS.md must be marked MVR_BASELINE before Phase 01 completion");
      }
      if (!docText.includes(`**Revision:** ${revision}`)) {
        errors.push(`REQUIREMENTS.md revision header does not match state revision (${revision})`);
      }
    }

    if (errors.length === 0 && markPassed) {
      const ts = nowIso();
      state.phase_status = "PASSED";
      state.pending_action = null;
      state.timestamps = { ...(state.timestamps || {}), updated_at: ts };
      saveJson(interviewPath, state);
      if (workflow) {
        workflow.active_phase = "01";
        workflow.next_available_phase = "02";
        workflow.phases = workflow.phases || {};
        workflow.phases["01"] = {
          ...(workflow.phases["01"] || {}),
          status: "PASSED",
          pending_action: null,
          revision,
          published_revision: publishedRevision,
          approved_revision: approvedRevision,
          updated_at: ts,
        };
        saveJson(workflowPath, workflow);
      }
      phaseStatus = "PASSED";
    }
  }

  const res = {
    valid: errors.length === 0,
    mode,
    revision,
    phase_status: phaseStatus,
    review_status: reviewStatus,
    errors,
  };
  if (warnings.length) res.warnings = warnings;
  if (phaseStatus === "PASSED") res.next_available_phase = "02";
  return res;
}

let stateDir = "docs/homepage";
let mode = "final";
let markPassed = false;
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === "--state-dir") stateDir = process.argv[++i];
  else if (a === "--mode") mode = process.argv[++i];
  else if (a === "--mark-passed") markPassed = true;
}

const result = validate(stateDir, mode, markPassed);
console.log(JSON.stringify(result));
process.exit(result.valid ? 0 : 1);
