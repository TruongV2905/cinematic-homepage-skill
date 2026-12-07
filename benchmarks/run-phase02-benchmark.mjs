#!/usr/bin/env node
/**
 * Phase 02 Token & Footprint Benchmark Runner (Optimized: P2-A, P2-B, P2-C, P2-D).
 * Exercises the real update-design.mjs & validate-design.mjs CLIs end-to-end.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");
const UPD_REQ = path.join(SKILL_ROOT, "scripts", "update-requirements.mjs");
const UPD_DES = path.join(SKILL_ROOT, "scripts", "update-design.mjs");
const VAL_DES = path.join(SKILL_ROOT, "scripts", "validate-design.mjs");

function estimateTokens(text) {
  return text ? Math.ceil(text.length / 3.8) : 0;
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

function sumSkillTokens(relPaths) {
  return relPaths.reduce((acc, p) => acc + fileMetrics(p).est_tokens, 0);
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
    if (!expectFail) throw new Error(`CLI failed (${path.basename(script)}): ${err.stdout || err.message}`);
    return { data: JSON.parse(err.stdout), ms };
  }
}

function makeValidPng(width, height) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, "ascii");
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc(height * (1 + width * 3), 24);
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function seedPhase01S1(projectDir) {
  const stateDir = path.join(projectDir, "docs", "homepage");
  const p1 = {
    change_type: "ENRICHMENT",
    reason: "Aether Chrono S1 baseline",
    requirements: {
      R01: { status: "CONFIRMED", maturity: "INITIAL", value: "Aether Chrono luxury mechanical watch homepage", source: "user" },
      R02: { status: "DEFERRED", maturity: "INITIAL", value: "Brand name Aether Chrono; palette/typography deferred to Phase 02", source: "user", deferred: { detail: "Palette/typography", reason: "Phase 02", resolution_deadline: "Phase 02", affected_phases: ["02", "03", "06"] } },
      R03: { status: "CONFIRMED", maturity: "INITIAL", value: "Luxury watch collectors (B2C)", source: "user" },
      R04: { status: "CONFIRMED", maturity: "INITIAL", value: "Primary CTA: Book Private Viewing", source: "user", constraints: ["Primary CTA text must be Book Private Viewing"] },
      R05: { status: "CONFIRMED", maturity: "INITIAL", value: "Hero -> Craftsmanship -> Movement -> Heritage -> CTA", source: "agent" },
      R06: { status: "CONFIRMED", maturity: "INITIAL", value: "Dark chiaroscuro macro cinematography", source: "user" },
      R07: { status: "CONFIRMED", maturity: "INITIAL", value: "Intimate horological reveal", source: "agent" },
      R08: { status: "CONFIRMED", maturity: "INITIAL", value: "Smooth motion + prefers-reduced-motion", source: "user" },
      R09: { status: "CONFIRMED", maturity: "INITIAL", value: "No 3D models yet; labeled placeholders in Phase 02", source: "user" },
      R10: { status: "CLEAR", maturity: "INITIAL", value: "React 19, TypeScript, Vite 8", source: "workspace" },
      R11: { status: "CONFIRMED", maturity: "INITIAL", value: "Desktop/mobile smooth perf, reduced-motion, labeled placeholders", source: "user" },
      R12: { status: "CONFIRMED", maturity: "INITIAL", value: ["CTA functional", "Responsive", "Reduced-motion fallback", "Clean build"], source: "agent" },
    },
  };
  runCli(UPD_REQ, ["--state-dir", stateDir, "--ensure-init", "--payload-stdin", "--auto-review-mvr", "--render-doc"], false, JSON.stringify(p1));
  runCli(UPD_REQ, ["--state-dir", stateDir, "--approve", "--render-doc", "--mark-passed"]);
}

function writeVisualAssets(projectDir) {
  const docsDir = path.join(projectDir, "docs", "homepage");
  fs.mkdirSync(path.join(docsDir, "wireframes"), { recursive: true });
  fs.mkdirSync(path.join(docsDir, "styleframes"), { recursive: true });
  fs.writeFileSync(
    path.join(docsDir, "wireframes", "desktop.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1800" viewBox="0 0 1440 1800">\n  <g id="SEC-HERO"><rect x="0" y="0" width="1440" height="900"/><text x="80" y="420">Aether Chrono - Book Private Viewing</text></g>\n  <g id="SEC-MOVEMENT"><rect x="0" y="900" width="1440" height="900"/><text x="80" y="1300">Caliber Placeholder [3D CAD Pending]</text></g>\n</svg>\n`,
    "utf8"
  );
  fs.writeFileSync(
    path.join(docsDir, "wireframes", "mobile.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" width="390" height="1400" viewBox="0 0 390 1400">\n  <g id="SEC-HERO"><rect x="0" y="0" width="390" height="700"/><text x="20" y="340">Aether Chrono - Book Private Viewing</text></g>\n  <g id="SEC-MOVEMENT"><rect x="0" y="700" width="390" height="700"/><text x="20" y="1000">Caliber Placeholder [3D CAD Pending]</text></g>\n</svg>\n`,
    "utf8"
  );
  const pngBuf = makeValidPng(1440, 900);
  fs.writeFileSync(path.join(docsDir, "styleframes", "hero.png"), pngBuf);
  fs.writeFileSync(path.join(docsDir, "styleframes", "key-section.png"), pngBuf);
}

function buildDraftPayload() {
  return {
    project_name: "Aether Chrono",
    source: "agent",
    reason: "Initial Phase 02 art direction draft",
    change: "Create D01-D08 baseline",
    affected_phases: [],
    tokens_merge: {
      colors: {
        primary: "#C8A96E", secondary: "#8C734B", accent: "#E2C992",
        background: "#0B0C0E", surface: "#14161A", text: "#F4F1EA",
        text_muted: "#B8B2A6", text_on_primary: "#0B0C0E", border: "#2B2E36",
        semantic: { success: "#4CAF50", warning: "#E5A93C", error: "#E05A47", info: "#6AA9E9" },
        interaction: { hover: "#D9BD86", active: "#B59557", focus: "#E2C992", disabled: "#4B4F58" },
        overlays: { media_scrim: { color: "#0B0C0E", opacity: 0.6 }, text_on_media: "#F4F1EA", fallback_background_ref: "#/colors/surface" },
        contrast_pairs: [
          { id: "CP-001", foreground: "#/colors/text", background: "#/colors/background", type: "normal-text", validation_mode: "computed" },
          { id: "CP-002", foreground: "#/colors/text_muted", background: "#/colors/background", type: "normal-text", validation_mode: "computed" },
          { id: "CP-003", foreground: "#/colors/text", background: "#/colors/surface", type: "normal-text", validation_mode: "computed" },
          { id: "CP-004", foreground: "#/colors/text_on_primary", background: "#/colors/primary", type: "normal-text", validation_mode: "computed" },
          { id: "CP-005", foreground: "#/colors/overlays/text_on_media", background: "#/colors/overlays/fallback_background_ref", type: "normal-text", validation_mode: "computed" },
        ],
      },
      typography: {
        families: {
          heading: { family: "Cormorant Garamond", fallbacks: ["Georgia", "serif"], source_ref: "Google Fonts", license_ref: "OFL-1.1", supported_languages: ["en", "vi"] },
          body: { family: "Inter", fallbacks: ["system-ui", "sans-serif"], source_ref: "Google Fonts", license_ref: "OFL-1.1", supported_languages: ["en", "vi"] },
        },
        scale: {
          display: { size: 64, weight: 600, line_height: 1.05, letter_spacing: -0.02 },
          h1: { size: 48, weight: 600, line_height: 1.1, letter_spacing: -0.015 },
          h2: { size: 36, weight: 500, line_height: 1.2, letter_spacing: -0.01 },
          h3: { size: 24, weight: 500, line_height: 1.3, letter_spacing: 0 },
          body: { size: 16, weight: 400, line_height: 1.6, letter_spacing: 0 },
          caption: { size: 13, weight: 400, line_height: 1.4, letter_spacing: 0.02 },
          button: { size: 14, weight: 600, line_height: 1.2, letter_spacing: 0.04 },
        },
      },
      layout: {
        breakpoints: { mobile: 0, tablet: 768, desktop: 1280 },
        container: { max_width: 1280, padding_inline: { mobile: 20, tablet: 32, desktop: 64 } },
        grid: { columns: { mobile: 4, tablet: 8, desktop: 12 }, gutter: { mobile: 16, tablet: 24, desktop: 24 } },
        spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, "2xl": 48, "3xl": 64 },
        section_spacing: { mobile: 64, desktop: 120 },
        radius: { none: "0px", sm: 4, md: 8, lg: 16, full: "9999px" },
        shadow: { none: "none", sm: "0 2px 8px rgba(0,0,0,0.3)", md: "0 8px 24px rgba(0,0,0,0.4)", lg: "0 16px 48px rgba(0,0,0,0.5)" },
        media: { aspect_ratios: { hero: "16:9", card: "4:3" }, object_fit: "cover", overflow: "hidden" },
      },
    },
    section_updates: {
      D01: "- **Requirement References:** R01-R04, R11\n- **Brand Personality:** Precision horology, nocturnal luxury\n- **Visual Keywords:** chiaroscuro, brushed titanium, warm champagne\n- **Rationale:** Matches Swiss luxury collectors",
      D02: "- **Requirement References:** R02, R06, R07, R11\n- **Concept:** Nocturnal Atelier Chiaroscuro\n- **Visual Signature:** Rim-lit dark stage with 1px champagne hairlines\n- **Rationale & Trade-offs:** High contrast macro focus",
      D06: "- **Requirement References:** R06, R08-R11\n- **Imagery & Lighting:** Directional warm rim lighting on dark obsidian\n- **Fallback:** Labeled placeholders until Phase 04/05\n- **Existing Asset Inventory:** REQUIREMENTS.md — R09",
      D07: "- **Desktop / Mobile:** `wireframes/desktop.svg`, `wireframes/mobile.svg`\n- **Layout Rationale:** 12-col desktop / 4-col mobile preserving Book Private Viewing CTA",
      D08: "- **Motion Purpose:** Slow mechanical reveal\n- **Reduced-Motion Fallback:** Static high-contrast chiaroscuro frame\n- **Media-Unavailable Fallback:** Labeled placeholder",
    },
    decision_updates: {
      D01: { status: "CLEAR", maturity: "COMPLETE", source: "user" },
      D02: { status: "CLEAR", maturity: "COMPLETE", source: "user" },
      D03: { status: "DELEGATED", maturity: "COMPLETE", source: "agent", delegated_scope: "Palette & contrast" },
      D04: { status: "DELEGATED", maturity: "COMPLETE", source: "agent", delegated_scope: "Typography" },
      D05: { status: "DELEGATED", maturity: "COMPLETE", source: "agent", delegated_scope: "Grid & spacing" },
      D06: { status: "CLEAR", maturity: "COMPLETE", source: "user" },
      D07: { status: "DELEGATED", maturity: "COMPLETE", source: "agent", delegated_scope: "Wireframes", artifacts: { desktop: "wireframes/desktop.svg", mobile: "wireframes/mobile.svg" } },
      D08: { status: "PROPOSED", maturity: "COMPLETE", source: "agent", previews: { hero: { section_id: "SEC-HERO", path: "styleframes/hero.png", width: 1440, height: 900 }, key_section: { section_id: "SEC-MOVEMENT", path: "styleframes/key-section.png", width: 1440, height: 900 } } },
    },
    deferred_design_details: [
      { parent_id: "D06", detail: "3D CAD geometry and render-mode", reason: "Scheduled for Phase 03/04", resolution_deadline: "Phase 04", blocks_phase_03: false, fallback: "Labeled placeholders", affected_phases: ["04"] },
    ],
    pending_action: "REVIEW_DESIGN",
    phase_status: "WAITING_USER",
  };
}

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "chp-p2-opt-"));

try {
  const phase02Files = [
    "SKILL.md",
    "workflows/phase-02-design.md",
    "references/design/design-matrix.md",
    "references/design/design-proposal-rules.md",
    "references/design/art-and-tokens.md",
    "references/design/layouts-and-previews.md",
    "references/shared/change-management.md",
    "checklists/phase-02-gate.md",
    "templates/art-direction.template.md",
    "templates/design-tokens.template.json",
  ].map(fileMetrics);

  const scenarios = [];

  // P2-A: 2 CLI calls total (--ensure-init/--payload-stdin/--validate-draft + --approve/--mark-passed)
  {
    const proj = path.join(TMP, "p2-a");
    seedPhase01S1(proj);
    writeVisualAssets(proj);

    const r1 = runCli(
      UPD_DES,
      ["--root", proj, "--ensure-init", "--payload-stdin", "--validate-draft"],
      false,
      JSON.stringify(buildDraftPayload())
    );
    assert.equal(r1.data.status, "SUCCESS");
    assert.equal(r1.data.design_revision, 1);
    assert.equal(r1.data.validation.status, "DRAFT_VALIDATED");

    const r2 = runCli(UPD_DES, ["--root", proj, "--approve", "--mark-passed"]);
    assert.equal(r2.data.phase_status, "PASSED");
    assert.equal(r2.data.approval_revision, 1);
    assert.equal(r2.data.published_revision, 1);
    assert.equal(r2.data.next_available_phase, "03");
    assert.equal(r2.data.validation.status, "PASS_WITH_REVIEW");

    const loadedOpt = [
      "SKILL.md",
      "workflows/phase-02-design.md",
      "references/design/design-matrix.md",
      "references/design/art-and-tokens.md",
      "references/design/layouts-and-previews.md",
    ];
    scenarios.push({
      scenario: "P2-A: S1 -> Approved Design",
      skill_files_required: loadedOpt.length,
      skill_input_tokens: sumSkillTokens(loadedOpt),
      cli_calls: 2,
      cli_ms: r1.ms + r2.ms,
      manual_doc_output_tokens: 0,
      status: `${r1.data.validation.status} -> ${r2.data.phase_status}`,
    });
  }

  // P2-C: Contrast failure test + delta patch + re-approve
  {
    const proj = path.join(TMP, "p2-c");
    seedPhase01S1(proj);
    writeVisualAssets(proj);
    runCli(UPD_DES, ["--root", proj, "--ensure-init", "--payload-stdin", "--validate-draft"], false, JSON.stringify(buildDraftPayload()));
    runCli(UPD_DES, ["--root", proj, "--approve", "--mark-passed"]);

    const docsDir = path.join(proj, "docs", "homepage");
    const tokFile = path.join(docsDir, "design-tokens.json");
    const badTokens = JSON.parse(fs.readFileSync(tokFile, "utf8"));
    const origText = badTokens.colors.text;
    badTokens.colors.text = badTokens.colors.background;
    fs.writeFileSync(tokFile, JSON.stringify(badTokens, null, 2), "utf8");
    const rBad = runCli(VAL_DES, [docsDir, "--tokens-only"], true);
    assert.equal(rBad.data.status, "FAIL");
    badTokens.colors.text = origText;
    fs.writeFileSync(tokFile, JSON.stringify(badTokens, null, 2), "utf8");

    const patchPayload = {
      expected_requirements_revision: 1,
      expected_design_revision: 1,
      source: "user",
      reason: "Adjust body text contrast shade",
      change: "Update colors.text to #EFECE4",
      affected_phases: [],
      token_operations: [{ op: "replace", path: "#/colors/text", value: "#EFECE4" }],
      decision_updates: { D03: { status: "CONFIRMED", source: "user" } },
    };
    const rPatch = runCli(UPD_DES, ["--root", proj, "--payload-stdin"], false, JSON.stringify(patchPayload));
    assert.equal(rPatch.data.design_revision, 2);
    assert.equal(rPatch.data.approval_invalidated, true);
    assert.equal(rPatch.data.published_revision_preserved, 1);

    const rReApp = runCli(UPD_DES, ["--root", proj, "--approve", "--mark-passed"]);
    assert.equal(rReApp.data.published_revision, 2);
    assert.equal(rReApp.data.phase_status, "PASSED");

    const loadedP2C = [
      "SKILL.md",
      "workflows/phase-02-design.md",
      "references/design/art-and-tokens.md",
      "references/design/design-proposal-rules.md",
    ];
    scenarios.push({
      scenario: "P2-C: Contrast & Delta Revise",
      skill_files_required: loadedP2C.length,
      skill_input_tokens: sumSkillTokens(loadedP2C),
      cli_calls: 3,
      cli_ms: rBad.ms + rPatch.ms + rReApp.ms,
      manual_doc_output_tokens: 0,
      status: `FAIL -> rev ${rPatch.data.design_revision} -> ${rReApp.data.phase_status}`,
    });
  }

  // P2-D: Phase 01 CTA revision + sync Phase 02
  {
    const proj = path.join(TMP, "p2-d");
    seedPhase01S1(proj);
    writeVisualAssets(proj);
    runCli(UPD_DES, ["--root", proj, "--ensure-init", "--payload-stdin", "--validate-draft"], false, JSON.stringify(buildDraftPayload()));
    runCli(UPD_DES, ["--root", proj, "--approve", "--mark-passed"]);

    const docsDir = path.join(proj, "docs", "homepage");
    const rReq2 = runCli(UPD_REQ, [
      "--state-dir", docsDir, "--payload",
      JSON.stringify({
        change_type: "MATERIAL_CHANGE",
        reason: "Change CTA label to Request a Private Appointment",
        requirements: {
          R04: { status: "CONFIRMED", maturity: "INITIAL", value: "Primary CTA: Request a Private Appointment", source: "user" },
        },
      }),
      "--approve", "--render-doc", "--mark-passed",
    ]);
    assert.equal(rReq2.data.revision, 2);

    const syncPayload = {
      sync_requirements: true,
      expected_requirements_revision: 2,
      expected_design_revision: 1,
      source: "user",
      reason: "Sync CTA label to Request a Private Appointment",
      change: "Update D07 CTA copy reference",
      affected_phases: [],
      section_updates: { D07: "- **Desktop / Mobile:** `wireframes/desktop.svg`, `wireframes/mobile.svg`\n- **Layout Rationale:** Updated CTA to Request a Private Appointment" },
    };
    const rSync = runCli(UPD_DES, ["--root", proj, "--payload-stdin"], false, JSON.stringify(syncPayload));
    assert.equal(rSync.data.requirements_revision, 2);
    assert.equal(rSync.data.design_revision, 2);
    const rReApp2 = runCli(UPD_DES, ["--root", proj, "--approve", "--mark-passed"]);
    assert.equal(rReApp2.data.phase_status, "PASSED");

    const loadedP2D = [
      "SKILL.md",
      "workflows/phase-02-design.md",
      "references/shared/change-management.md",
      "references/design/layouts-and-previews.md",
    ];
    scenarios.push({
      scenario: "P2-D: Phase 01 CTA -> Phase 02 Sync",
      skill_files_required: loadedP2D.length,
      skill_input_tokens: sumSkillTokens(loadedP2D),
      cli_calls: 3,
      cli_ms: rReq2.ms + rSync.ms + rReApp2.ms,
      manual_doc_output_tokens: 0,
      status: `req_rev=2, des_rev=2 -> ${rReApp2.data.phase_status}`,
    });
  }

  console.log("=== PHASE 02 FILE FOOTPRINT (OPTIMIZED) ===");
  console.table(phase02Files);
  console.log("Total Phase 02 docs/templates tokens:", phase02Files.reduce((s, f) => s + f.est_tokens, 0));
  console.log("\n=== PHASE 02 SCENARIO BENCHMARK (OPTIMIZED) ===");
  console.table(scenarios);
} finally {
  fs.rmSync(TMP, { recursive: true, force: true });
}
