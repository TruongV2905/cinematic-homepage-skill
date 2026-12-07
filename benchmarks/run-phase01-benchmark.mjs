#!/usr/bin/env node
/**
 * Phase 01 Token & Footprint Benchmark Runner.
 * Executes all 4 canonical Phase 01 scenarios against the real CLI scripts
 * and measures selective context footprint, state growth, and output-token savings.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");
const UPD = path.join(SKILL_ROOT, "scripts", "update-requirements.mjs");
const VAL = path.join(SKILL_ROOT, "scripts", "validate-requirements.mjs");

// Token estimator calibrated for mixed Markdown/JSON (~3.8 chars/token for structured syntax)
function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 3.8);
}

function fileMetrics(relPath) {
  const full = path.join(SKILL_ROOT, relPath);
  const content = fs.readFileSync(full, "utf8");
  return {
    file: relPath,
    bytes: Buffer.byteLength(content, "utf8"),
    lines: content.split(/\r?\n/).length,
    est_tokens: estimateTokens(content),
  };
}

function stateFileTokens(dir, name) {
  const full = path.join(dir, name);
  if (!fs.existsSync(full)) return { bytes: 0, est_tokens: 0 };
  const content = fs.readFileSync(full, "utf8");
  return {
    bytes: Buffer.byteLength(content, "utf8"),
    est_tokens: estimateTokens(content),
  };
}

function runCli(script, args, expectFail = false, stdinText = null) {
  const t0 = performance.now();
  try {
    const out = execFileSync(process.execPath, [script, ...args], {
      encoding: "utf8",
      input: stdinText ?? undefined,
    });
    const ms = Math.round(performance.now() - t0);
    assert.equal(expectFail, false, `Expected failure but got: ${out}`);
    return { data: JSON.parse(out), ms };
  } catch (err) {
    const ms = Math.round(performance.now() - t0);
    if (!expectFail) throw new Error(`CLI failed: ${err.stdout || err.message}`);
    return { data: JSON.parse(err.stdout), ms };
  }
}

function sumSkillTokens(relPaths) {
  return relPaths.reduce((acc, p) => acc + fileMetrics(p).est_tokens, 0);
}

const TMP_BASE = fs.mkdtempSync(path.join(os.tmpdir(), "chp-bench-"));

try {
  // Measure individual skill file footprints
  const skillFiles = [
    "SKILL.md",
    "workflows/phase-01-specify.md",
    "references/specify/requirement-matrix.md",
    "references/specify/interview-rules.md",
    "references/specify/change-management.md",
    "checklists/phase-01-gate.md",
    "templates/interview-state.template.json",
    "templates/requirements.template.md",
  ].map(fileMetrics);

  const results = [];

  // =========================================================================
  // SCENARIO A: Rich 1-Turn MVR (2 CLI calls total: --ensure-init/--payload-stdin/--auto-review-mvr/--render-doc + --approve/--render-doc/--mark-passed)
  // =========================================================================
  {
    const dir = path.join(TMP_BASE, "scenario-a");
    let totalMs = 0;
    let cliCalls = 0;

    const p1 = {
      change_type: "ENRICHMENT",
      reason: "Extract rich user prompt & propose missing MVR items",
      requirements: {
        R01: { status: "CONFIRMED", maturity: "INITIAL", value: "Aether Chrono luxury mechanical watch homepage", source: "user" },
        R03: { status: "CONFIRMED", maturity: "INITIAL", value: "High-net-worth horology collectors (B2C)", source: "user" },
        R04: { status: "CONFIRMED", maturity: "INITIAL", value: "Private boutique viewing; CTA: Book Private Viewing", source: "user" },
        R06: { status: "CONFIRMED", maturity: "INITIAL", value: "Dark chiaroscuro macro cinematography", source: "user" },
        R09: { status: "DELEGATED", maturity: "INITIAL", value: "Labeled 3D macro placeholders in Phase 02", source: "delegated", delegated_scope: "Phase 02 visual placeholders", rationale: "No 3D CAD yet" },
        R12: { status: "PROPOSED", maturity: "INITIAL", value: ["All sections & CTA functional", "Desktop/mobile responsive", "prefers-reduced-motion supported"], source: "agent_proposal" },
      },
    };
    const rUp = runCli(
      UPD,
      ["--state-dir", dir, "--ensure-init", "--payload-stdin", "--auto-review-mvr", "--render-doc"],
      false,
      JSON.stringify(p1)
    );
    totalMs += rUp.ms; cliCalls++;
    assert.equal(rUp.data.mvr_ready, true);
    assert.equal(rUp.data.review_status, "PENDING_APPROVAL");
    assert.equal(rUp.data.pending_action, "REVIEW_REQUIREMENTS");
    assert.equal(rUp.data.phase_status, "WAITING_USER");
    assert.equal(rUp.data.document_status, "DRAFT");

    const rFinal = runCli(UPD, ["--state-dir", dir, "--approve", "--render-doc", "--mark-passed"]);
    totalMs += rFinal.ms; cliCalls++;
    assert.equal(rFinal.data.document_status, "MVR_BASELINE");
    assert.equal(rFinal.data.gate_b_valid, true);
    assert.equal(rFinal.data.phase_status, "PASSED");
    assert.equal(rFinal.data.next_available_phase, "02");

    const loadedSkillFiles = ["SKILL.md", "workflows/phase-01-specify.md", "references/specify/requirement-matrix.md"];
    const docSaved = stateFileTokens(dir, "REQUIREMENTS.md").est_tokens;
    const stateFinal = stateFileTokens(dir, "interview-state.json");

    results.push({
      scenario: "A: Rich 1-Turn MVR",
      turns: 2,
      cli_calls: cliCalls,
      cli_ms: totalMs,
      skill_files_loaded: loadedSkillFiles.length,
      skill_input_tokens: sumSkillTokens(loadedSkillFiles),
      state_read_tokens: stateFinal.est_tokens,
      output_tokens_saved_by_render_doc: docSaved * 2, // DRAFT + MVR_BASELINE
      final_revision: rFinal.data.revision,
    });
  }

  // =========================================================================
  // SCENARIO B: Multi-round Interview (3 rounds) -> Approve -> PASSED
  // =========================================================================
  {
    const dir = path.join(TMP_BASE, "scenario-b");
    let totalMs = 0;
    let cliCalls = 0;
    let stateReadCumulative = 0;

    totalMs += runCli(UPD, ["--init", "--state-dir", dir]).ms; cliCalls++;

    // Round 1: sparse prompt, ask Q01 (R04), Q02 (R06)
    const r1 = {
      change_type: "ENRICHMENT",
      reason: "Initial sparse input",
      increment_round: true,
      requirements: {
        R01: { status: "CLEAR", maturity: "INITIAL", value: "Smart espresso machine homepage", source: "user" },
      },
      pending_questions: [
        { question_id: "Q01", requirement_id: "R04", type: "SINGLE_CHOICE", based_on_revision: 1 },
        { question_id: "Q02", requirement_id: "R06", type: "SINGLE_CHOICE", based_on_revision: 1 },
      ],
      pending_action: "ANSWER_QUESTIONS",
      phase_status: "WAITING_USER",
    };
    totalMs += runCli(UPD, ["--state-dir", dir, "--payload", JSON.stringify(r1)]).ms; cliCalls++;
    stateReadCumulative += stateFileTokens(dir, "interview-state.json").est_tokens;

    // Round 2: user answers Q01 only, still ask Q02 + Q03 (R09)
    const r2 = {
      change_type: "ENRICHMENT",
      reason: "Round 2 partial answer + R09 question",
      increment_round: true,
      remove_question_ids: ["Q01"],
      requirements: {
        R03: { status: "PROPOSED", maturity: "INITIAL", value: "Home specialty coffee enthusiasts", source: "agent_proposal" },
        R04: { status: "CONFIRMED", maturity: "INITIAL", value: "Pre-order launch reservation", source: "user" },
      },
      pending_questions: [
        { question_id: "Q02", requirement_id: "R06", type: "SINGLE_CHOICE", based_on_revision: 1 },
        { question_id: "Q03", requirement_id: "R09", type: "OPEN_TEXT", based_on_revision: 2 },
      ],
      pending_action: "ANSWER_QUESTIONS",
      phase_status: "WAITING_USER",
    };
    totalMs += runCli(UPD, ["--state-dir", dir, "--payload", JSON.stringify(r2)]).ms; cliCalls++;
    stateReadCumulative += stateFileTokens(dir, "interview-state.json").est_tokens;

    // Round 3: user answers Q02 & Q03 -> MVR satisfied -> PENDING_APPROVAL
    const r3 = {
      change_type: "ENRICHMENT",
      reason: "Resolve Q02 and Q03 for MVR",
      remove_question_ids: ["Q02", "Q03"],
      requirements: {
        R06: { status: "CONFIRMED", maturity: "INITIAL", value: "Warm brushed-steel industrial studio aesthetic", source: "user" },
        R09: { status: "CONFIRMED", maturity: "INITIAL", value: "Studio product renders available; video deferred to Phase 05", source: "user" },
        R12: { status: "PROPOSED", maturity: "INITIAL", value: ["Pre-order CTA working", "Responsive & accessible"], source: "agent_proposal" },
      },
      review: { status: "PENDING_APPROVAL", reviewed_revision: 3 },
      pending_action: "REVIEW_REQUIREMENTS",
      phase_status: "WAITING_USER",
    };
    totalMs += runCli(UPD, ["--state-dir", dir, "--payload", JSON.stringify(r3), "--render-doc"]).ms; cliCalls++;
    stateReadCumulative += stateFileTokens(dir, "interview-state.json").est_tokens;

    totalMs += runCli(VAL, ["--state-dir", dir, "--mode", "mvr"]).ms; cliCalls++;
    totalMs += runCli(UPD, ["--state-dir", dir, "--approve", "--render-doc"]).ms; cliCalls++;
    const rFin = runCli(VAL, ["--state-dir", dir, "--mode", "final", "--mark-passed"]);
    totalMs += rFin.ms; cliCalls++;
    assert.equal(rFin.data.phase_status, "PASSED");

    const loadedSkillFiles = [
      "SKILL.md",
      "workflows/phase-01-specify.md",
      "references/specify/requirement-matrix.md",
      "references/specify/interview-rules.md",
    ];
    const docSaved = stateFileTokens(dir, "REQUIREMENTS.md").est_tokens;

    results.push({
      scenario: "B: 3-Round Interview",
      turns: 4,
      cli_calls: cliCalls,
      cli_ms: totalMs,
      skill_files_loaded: loadedSkillFiles.length,
      skill_input_tokens: sumSkillTokens(loadedSkillFiles),
      state_read_tokens: stateReadCumulative,
      output_tokens_saved_by_render_doc: docSaved * 2,
      final_revision: rFin.data.revision,
    });
  }

  // =========================================================================
  // SCENARIO C: Cold /status & /resume
  // =========================================================================
  {
    const dir = path.join(TMP_BASE, "scenario-b"); // reuse populated PASSED state
    const wfTokens = stateFileTokens(dir, "workflow-state.json").est_tokens;
    const intTokens = stateFileTokens(dir, "interview-state.json").est_tokens;
    const statusSkillTokens = sumSkillTokens(["SKILL.md"]); // Fast-path skips workflow & references

    results.push({
      scenario: "C: Cold /status (fast-path)",
      turns: 1,
      cli_calls: 0,
      cli_ms: 0,
      skill_files_loaded: 1,
      skill_input_tokens: statusSkillTokens,
      state_read_tokens: wfTokens + intTokens,
      output_tokens_saved_by_render_doc: 0,
      final_revision: 3,
    });
  }

  // =========================================================================
  // SCENARIO D: Post-approval /revise (MATERIAL_CHANGE)
  // =========================================================================
  {
    const dir = path.join(TMP_BASE, "scenario-a");
    let totalMs = 0;
    let cliCalls = 0;

    const revPayload = {
      change_type: "MATERIAL_CHANGE",
      reason: "Switch visual style to Bright Swiss editorial minimalism",
      requirements: {
        R06: { status: "CONFIRMED", maturity: "INITIAL", value: "Bright Swiss editorial minimalism", source: "user" },
      },
      phase_status: "NEEDS_REVIEW",
    };
    const rRev = runCli(UPD, ["--state-dir", dir, "--payload", JSON.stringify(revPayload)]);
    totalMs += rRev.ms; cliCalls++;
    assert.equal(rRev.data.revision, 2);
    assert.equal(rRev.data.review_status, "NEEDS_REVIEW");

    const rApp2 = runCli(UPD, ["--state-dir", dir, "--approve", "--render-doc"]);
    totalMs += rApp2.ms; cliCalls++;
    const rFin2 = runCli(VAL, ["--state-dir", dir, "--mode", "final", "--mark-passed"]);
    totalMs += rFin2.ms; cliCalls++;
    assert.equal(rFin2.data.phase_status, "PASSED");

    const loadedSkillFiles = ["SKILL.md", "workflows/phase-01-specify.md", "references/specify/change-management.md"];
    const docSaved = stateFileTokens(dir, "REQUIREMENTS.md").est_tokens;
    const stateFinal = stateFileTokens(dir, "interview-state.json");

    results.push({
      scenario: "D: Post-approval /revise",
      turns: 2,
      cli_calls: cliCalls,
      cli_ms: totalMs,
      skill_files_loaded: loadedSkillFiles.length,
      skill_input_tokens: sumSkillTokens(loadedSkillFiles),
      state_read_tokens: stateFinal.est_tokens,
      output_tokens_saved_by_render_doc: docSaved,
      final_revision: rFin2.data.revision,
    });
  }

  const report = {
    generated_at: new Date().toISOString(),
    skill_files: skillFiles,
    total_skill_docs_tokens: skillFiles.reduce((s, f) => s + f.est_tokens, 0),
    scenarios: results,
  };

  const outPath = path.join(__dirname, "latest-report.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n", "utf8");

  console.log("=== PHASE 01 TOKEN & FOOTPRINT BENCHMARK ===");
  console.table(skillFiles);
  console.log("\n=== SCENARIO RESULTS (Estimated Tokens & CLI Timing) ===");
  console.table(results);
  console.log(`Report saved to: ${path.relative(SKILL_ROOT, outPath)}`);
} finally {
  fs.rmSync(TMP_BASE, { recursive: true, force: true });
}
