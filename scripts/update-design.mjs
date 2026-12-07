#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");
const TOKENS_TEMPLATE = path.join(SKILL_ROOT, "templates", "design-tokens.template.json");
const ART_TEMPLATE = path.join(SKILL_ROOT, "templates", "art-direction.template.md");
const VALIDATOR_SCRIPT = path.join(__dirname, "validate-design.mjs");

// ============================================================
// 1. Constants
// ============================================================

const DESIGN_IDS = [
  "D01", "D02", "D03", "D04",
  "D05", "D06", "D07", "D08"
];

const DESIGN_STATUS = new Set([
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
  "SUPERSEDED"
]);

const MATURITIES = new Set([
  "NONE",
  "INITIAL",
  "COMPLETE"
]);

const TOKEN_OWNERS = {
  colors: "D03",
  typography: "D04",
  layout: "D05"
};

const SECTION_HEADINGS = {
  D01: "D01 Brand Direction",
  D02: "D02 Visual Concept",
  D03: "D03 Color System",
  D04: "D04 Typography System",
  D05: "D05 Layout System",
  D06: "D06 Visual Asset Direction",
  D07: "D07 Wireframe and Composition",
  D08: "D08 Motion Direction"
};

const DEPENDENCIES = {
  D01: [],
  D02: ["D01"],
  D03: ["D01", "D02"],
  D04: ["D01", "D02"],
  D05: ["D02"],
  D06: ["D02"],
  D07: ["D04", "D05", "D06"],
  D08: ["D02", "D03", "D04", "D05", "D06", "D07"]
};

const SECTION_ID_PATTERN =
  /^SEC-[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/;

const FORBIDDEN_KEYS = new Set([
  "__proto__",
  "prototype",
  "constructor"
]);

const CUSTOM_NOTES = "<!-- CUSTOM_NOTES -->";

// ============================================================
// 2. Utilities
// ============================================================

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function isObject(value) {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function clone(value) {
  return structuredClone(value);
}

function unique(values) {
  return [...new Set(values)];
}

function sameValue(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function assertRevision(value, name) {
  assert(
    Number.isSafeInteger(value) && value >= 0,
    `Invalid revision: ${name}`
  );
}

function assertSafeObject(value) {
  if (Array.isArray(value)) {
    value.forEach(assertSafeObject);
    return;
  }

  if (!isObject(value)) return;

  for (const [key, item] of Object.entries(value)) {
    assert(!FORBIDDEN_KEYS.has(key), `Unsafe key: ${key}`);
    assertSafeObject(item);
  }
}

function markdownCell(value) {
  return String(value ?? "")
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "\\|");
}

function sha256(content) {
  return crypto
    .createHash("sha256")
    .update(content)
    .digest("hex");
}

// ============================================================
// 3. CLI
// ============================================================

function parseArgs(args) {
  const options = {
    root: process.cwd(),
    stateDir: null,
    patch: null,
    payload: null,
    payloadStdin: false,
    init: false,
    ensureInit: false,
    force: false,
    approve: false,
    markPassed: false,
    validateDraft: false,
    validateTokens: false,
    dryRun: false
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--root":
        options.root = args[++i];
        break;

      case "--state-dir":
        options.stateDir = args[++i];
        break;

      case "--patch":
        options.patch = args[++i];
        break;

      case "--payload":
        options.payload = args[++i];
        break;

      case "--payload-stdin":
        options.payloadStdin = true;
        break;

      case "--init":
        options.init = true;
        break;

      case "--ensure-init":
        options.ensureInit = true;
        break;

      case "--force":
        options.force = true;
        break;

      case "--approve":
        options.approve = true;
        break;

      case "--mark-passed":
        options.markPassed = true;
        break;

      case "--validate-draft":
        options.validateDraft = true;
        break;

      case "--validate-tokens":
        options.validateTokens = true;
        break;

      case "--dry-run":
        options.dryRun = true;
        break;

      default:
        throw new Error(`Unknown argument: ${args[i]}`);
    }
  }

  assert(options.root || options.stateDir, "--root or --state-dir requires a value");
  if (!options.init && !options.approve && !options.markPassed && !options.validateDraft && !options.validateTokens) {
    assert(
      options.patch || options.payload || options.payloadStdin,
      "Provide --init, --patch, --payload, --payload-stdin, --approve, or --mark-passed"
    );
  }

  return options;
}

// ============================================================
// 4. JSON Pointer / Delta Processing
// ============================================================

function parsePointer(pointer) {
  assert(
    typeof pointer === "string" &&
    pointer.startsWith("#/"),
    `Invalid JSON Pointer: ${pointer}`
  );

  return pointer.slice(2).split("/").map(segment => {
    assert(
      !/~(?![01])/g.test(segment),
      `Invalid pointer escape: ${segment}`
    );

    const key = segment
      .replace(/~1/g, "/")
      .replace(/~0/g, "~");

    assert(
      !FORBIDDEN_KEYS.has(key),
      `Unsafe pointer segment: ${key}`
    );

    return key;
  });
}

function getPointer(document, pointer) {
  let current = document;

  for (const key of parsePointer(pointer)) {
    assert(
      current !== null &&
      typeof current === "object" &&
      Object.hasOwn(current, key),
      `Unresolved reference: ${pointer}`
    );

    current = current[key];
  }

  return current;
}

function resolveReference(document, pointer, visited = new Set()) {
  assert(
    !visited.has(pointer),
    `Circular reference: ${pointer}`
  );

  visited.add(pointer);

  const value = getPointer(document, pointer);

  if (
    typeof value === "string" &&
    value.startsWith("#/")
  ) {
    return resolveReference(document, value, visited);
  }

  assert(value !== null, `Null reference: ${pointer}`);

  return value;
}

function applyTokenOperation(tokens, operation) {
  const { op, path: pointer, value } = operation;

  assert(
    ["add", "replace", "remove"].includes(op),
    `Unsupported operation: ${op}`
  );

  const keys = parsePointer(pointer);
  const owner = TOKEN_OWNERS[keys[0]];

  assert(owner, `Protected token path: ${pointer}`);
  assert(keys.length > 1, "Cannot replace a token group");

  let parent = tokens;

  for (const key of keys.slice(0, -1)) {
    assert(
      isObject(parent) && Object.hasOwn(parent, key),
      `Missing parent path: ${pointer}`
    );

    parent = parent[key];
  }

  assert(
    isObject(parent),
    "Use whole-array replacement for array updates"
  );

  const key = keys.at(-1);
  const exists = Object.hasOwn(parent, key);

  if (op === "replace" || op === "remove") {
    assert(exists, `Target does not exist: ${pointer}`);
  }

  if (op === "add") {
    assert(!exists, `Target already exists: ${pointer}`);
  }

  if (op === "remove") {
    delete parent[key];
    return { changed: true, owner };
  }

  assert(value !== undefined, `Missing value: ${pointer}`);
  assertSafeObject(value);

  if (exists && sameValue(parent[key], value)) {
    return { changed: false, owner };
  }

  parent[key] = clone(value);

  return { changed: true, owner };
}

// ============================================================
// 5. Reference Integrity
// ============================================================

function inspectReferences(document) {
  const issues = [];

  function walk(value, location) {
    if (
      typeof value === "string" &&
      value.startsWith("#/")
    ) {
      try {
        resolveReference(document, value);
      } catch (error) {
        issues.push({
          path: location,
          reference: value,
          message: error.message
        });
      }

      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        walk(item, `${location}/${index}`);
      });
      return;
    }

    if (isObject(value)) {
      for (const [key, child] of Object.entries(value)) {
        walk(child, `${location}/${key}`);
      }
    }
  }

  walk(document, "#");

  return issues;
}

// ============================================================
// 6. Decision Processing
// ============================================================

function validateDecisionUpdate(id, update) {
  assert(
    DESIGN_IDS.includes(id),
    `Invalid design ID: ${id}`
  );

  assert(isObject(update), `Invalid decision update: ${id}`);

  const permitted = new Set([
    "status",
    "maturity",
    "source",
    "rationale",
    "delegated_scope",
    "value_ref",
    "deferred_details",
    "artifacts",
    "previews",
    "dependency_revisions"
  ]);

  for (const key of Object.keys(update)) {
    assert(
      permitted.has(key),
      `Protected decision field: ${id}.${key}`
    );
  }

  if (Object.hasOwn(update, "status")) {
    assert(
      DESIGN_STATUS.has(update.status),
      `Invalid decision status: ${id}`
    );

    assert(
      !["DEFERRED", "NOT_APPLICABLE", "SUPERSEDED"]
        .includes(update.status),
      `Required parent decision cannot use ${update.status}: ${id}`
    );
  }

  if (Object.hasOwn(update, "maturity")) {
    assert(
      MATURITIES.has(update.maturity),
      `Invalid maturity: ${id}`
    );
  }
}

function defaultValueRef(id, decision) {
  switch (id) {
    case "D01": return "ART-DIRECTION.md#d01-brand-direction";
    case "D02": return "ART-DIRECTION.md#d02-visual-concept";
    case "D03": return "design-tokens.json#/colors";
    case "D04": return "design-tokens.json#/typography";
    case "D05": return "design-tokens.json#/layout";
    case "D06": return "ART-DIRECTION.md#d06-visual-asset-direction";
    case "D07": return [
      decision?.artifacts?.desktop || "wireframes/desktop.svg",
      decision?.artifacts?.mobile || "wireframes/mobile.svg"
    ];
    case "D08": return [
      decision?.previews?.hero?.path || "styleframes/hero.webp",
      decision?.previews?.key_section?.path || "styleframes/key-section.webp",
      "ART-DIRECTION.md#d08-motion-direction"
    ];
  }
}

function deepMergeTokens(tokens, mergeObj, changedSet) {
  assert(isObject(mergeObj), "tokens_merge must be an object");
  for (const [group, patch] of Object.entries(mergeObj)) {
    const owner = TOKEN_OWNERS[group];
    assert(owner, `Protected token group in tokens_merge: ${group}`);
    assert(isObject(patch), `tokens_merge.${group} must be an object`);
    const mergeNode = (target, src) => {
      for (const [k, v] of Object.entries(src)) {
        assert(!FORBIDDEN_KEYS.has(k), `Unsafe key: ${k}`);
        if (isObject(v) && isObject(target[k])) {
          mergeNode(target[k], v);
        } else if (!sameValue(target[k], v)) {
          target[k] = clone(v);
          changedSet.add(owner);
        }
      }
    };
    mergeNode(tokens[group], patch);
  }
}

function initPhase02(root, stateFile, tokensFile, artFile, force = false) {
  assert(fs.existsSync(stateFile), `Missing workflow-state.json at ${stateFile}`);
  const state = readJSON(stateFile);
  const p1 = state.phases?.["01"];
  assert(
    p1?.status === "PASSED" && p1?.revision != null && p1?.revision === p1?.approved_revision && p1?.revision === p1?.published_revision,
    "Phase 01 must be PASSED with aligned approved/published revision before initializing Phase 02"
  );

  if (state.phases?.["02"] && state.design_decisions && !force && fs.existsSync(tokensFile) && fs.existsSync(artFile)) {
    return { status: "ALREADY_INITIALIZED", design_revision: state.design_revision ?? 0, requirements_revision: state.requirements_revision };
  }

  const reqRev = p1.revision;
  const ts = new Date().toISOString();
  state.active_phase = "02";
  state.requirements_revision = reqRev;
  state.design_revision = 0;
  state.approval_revision = null;
  state.published_revision = null;
  state.updated_at = ts;
  state.phases["02"] = {
    name: "Art Direction",
    status: "IN_PROGRESS",
    pending_action: null,
    requirements_revision: reqRev,
    design_revision: 0,
    approval_revision: null,
    published_revision: null,
    updated_at: ts
  };
  state.phases["03"] ??= { name: "Storyboard & Planning", status: "PENDING" };
  state.design_interaction = {
    proposal_round: 0,
    budget: { target_rounds: 3, max_rounds: 4, max_questions_per_round: 3, max_retries_per_issue: 1, issue_attempts: {} },
    pending_questions: []
  };
  state.design_decisions = {};
  for (const id of DESIGN_IDS) {
    state.design_decisions[id] = {
      status: "MISSING",
      maturity: "NONE",
      source: null,
      revision: 0,
      depends_on: [...DEPENDENCIES[id]],
      dependency_revisions: {},
      value_ref: defaultValueRef(id, null),
      review_required: false,
      validation_stale: false
    };
  }
  state.deferred_design_details ??= [];
  state.blockers ??= [];
  state.design_change_history ??= [];

  const tokens = readJSON(TOKENS_TEMPLATE);
  tokens.metadata = { requirements_revision: reqRev, design_revision: 0 };

  let art = fs.readFileSync(ART_TEMPLATE, "utf8");
  const replacements = {
    "{{project_name}}": "Homepage Project",
    "{{phase_status}}": "IN_PROGRESS",
    "{{requirements_revision}}": String(reqRev),
    "{{design_revision}}": "0",
    "{{approval_revision}}": "—",
    "{{published_revision}}": "—",
    "{{updated_at}}": ts,
    "{{visual_reference_rows}}": "| - | None | - | - |",
    "{{media_direction_rows}}": "| - | None | - | - | - | - |",
    "{{responsive_exception_rows}}": "| - | None | - | - |",
    "{{retired_section_rows}}": "| - | None | - |",
    "{{section_migration_rows}}": "| - | - | - | None |",
    "{{assumption_rows}}": "| - | None | - | - |",
    "{{delegated_decision_rows}}": "| - | None | - | - |",
    "{{deferred_detail_rows}}": "| - | None | - | - | - | - | - |",
    "{{unresolved_blocker_rows}}": "| - | None | - | - | - |",
    "{{change_history_rows}}": `| 0 | D01–D08 | INIT | Initialize Phase 02 workspace | system | ${ts} | — |`
  };
  for (const [k, v] of Object.entries(replacements)) art = art.replaceAll(k, v);
  art = art.replace(/\{\{[^{}\n]+\}\}/g, "—");

  fs.mkdirSync(root, { recursive: true });
  atomicWrite(tokensFile, JSON.stringify(tokens, null, 2) + "\n");
  atomicWrite(artFile, art);
  atomicWrite(stateFile, JSON.stringify(state, null, 2) + "\n");

  return {
    status: "INITIALIZED",
    requirements_revision: reqRev,
    design_revision: 0
  };
}

function syncArtTables(managed, state, projectName = null) {
  let out = managed;
  if (projectName) out = updateMetadataRow(out, "Project", projectName);

  const assumedRows = [];
  const delegatedRows = [];
  for (const id of DESIGN_IDS) {
    const d = state.design_decisions?.[id];
    if (!d) continue;
    if (d.status === "ASSUMED") {
      assumedRows.push(`| ${id} | ${markdownCell(d.rationale || "Provisional default")} | ${markdownCell(d.source || "agent")} | 02–08 |`);
    }
    if (d.status === "DELEGATED") {
      delegatedRows.push(`| ${id} | ${markdownCell(d.delegated_scope || "Delegated design choice")} | ${markdownCell(d.rationale || "Authorized delegation")} | 02–08 |`);
    }
  }
  const replaceTableSection = (md, heading, header, rows, emptyRow) => {
    const target = `## ${heading}`;
    if (!md.includes(target)) return md;
    return replaceSection(md, heading, header + "\n" + (rows.length ? rows.join("\n") : emptyRow));
  };

  out = replaceTableSection(
    out, "Assumptions",
    "| Decision ID | Assumption | Source | Affected Phases |\n| :---------- | :--------- | :----- | :-------------- |",
    assumedRows, "| - | None | - | - |"
  );
  out = replaceTableSection(
    out, "Delegated Decisions",
    "| Decision ID | Delegated Scope | Rationale | Affected Phases |\n| :---------- | :-------------- | :-------- | :-------------- |",
    delegatedRows, "| - | None | - | - |"
  );

  const defRows = (state.deferred_design_details || []).map(x =>
    `| ${markdownCell(x.parent_id)} | ${markdownCell(x.detail || x.reason)} | ${markdownCell(x.reason)} | ${markdownCell(x.resolution_deadline)} | ${markdownCell((x.dependencies || []).join(", ") || "—")} | ${markdownCell(x.fallback || "—")} | ${markdownCell((x.affected_phases || []).join(", ") || "—")} |`
  );
  out = replaceTableSection(
    out, "Deferred Details",
    "| Parent ID | Detail | Reason | Resolution Deadline | Dependencies | Fallback | Affected Phases |\n| :-------- | :----- | :----- | :------------------ | :----------- | :------- | :-------------- |",
    defRows, "| - | None | - | - | - | - | - |"
  );

  const blockerRows = (state.blockers || []).filter(b => (b.status ?? "OPEN") === "OPEN").map(b =>
    `| ${markdownCell(b.blocker_id || "B01")} | ${markdownCell((b.related_ids || [b.decision_id || b.requirement_id]).filter(Boolean).join(", "))} | ${markdownCell(b.description || b.reason)} | ${markdownCell(b.required_resolution || "—")} | ${markdownCell((b.affected_phases || ["02"]).join(", "))} |`
  );
  out = replaceTableSection(
    out, "Unresolved Blockers",
    "| Blocker ID | Related IDs | Description | Required Resolution | Affected Phases |\n| :--------- | :---------- | :---------- | :------------------ | :-------------- |",
    blockerRows, "| - | None | - | - | - |"
  );
  return out;
}

function runValidator(root, extraFlags = []) {
  try {
    const out = execFileSync(process.execPath, [VALIDATOR_SCRIPT, root, ...extraFlags], { encoding: "utf8" });
    return { ok: true, result: JSON.parse(out) };
  } catch (err) {
    let parsed = null;
    try { parsed = JSON.parse(err.stdout || "{}"); } catch {}
    return { ok: false, result: parsed || { status: "ERROR", message: err.message } };
  }
}

function updateDecision(state, id, update) {
  validateDecisionUpdate(id, update);

  const current = state.design_decisions[id];

  assert(
    isObject(current),
    `Decision is not initialized: ${id}`
  );

  const next = {
    ...current,
    ...clone(update)
  };

  if (id === "D07" && update.artifacts && !Object.hasOwn(update, "value_ref")) {
    next.value_ref = defaultValueRef("D07", next);
  }
  if (id === "D08" && update.previews && !Object.hasOwn(update, "value_ref")) {
    next.value_ref = defaultValueRef("D08", next);
  }

  if (next.status === "DELEGATED") {
    assert(
      typeof next.delegated_scope === "string" &&
      next.delegated_scope.trim(),
      `Missing delegated_scope: ${id}`
    );
  }

  if (
    next.status === "CONFIRMED" &&
    current.status !== "CONFIRMED"
  ) {
    assert(
      next.source === "user",
      `Confirmation requires user evidence: ${id}`
    );
  }

  if (next.status !== "DELEGATED") {
    delete next.delegated_scope;
  }

  if (
    ["MISSING", "AMBIGUOUS", "CONFLICTING"]
      .includes(next.status)
  ) {
    next.maturity = "NONE";
  }

  if (sameValue(current, next)) return false;

  state.design_decisions[id] = next;
  return true;
}

// ============================================================
// 7. Dependency Analysis
// ============================================================

function collectAffectedDecisions(state, directlyChanged) {
  const affected = new Set(directlyChanged);

  let expanded = true;

  while (expanded) {
    expanded = false;

    for (const [id, decision] of Object.entries(
      state.design_decisions
    )) {
      const dependencies = decision.depends_on ?? [];

      assert(
        Array.isArray(dependencies),
        `Invalid dependencies: ${id}`
      );

      if (
        !affected.has(id) &&
        dependencies.some(dep => affected.has(dep))
      ) {
        affected.add(id);
        expanded = true;
      }
    }
  }

  return [...affected].sort();
}

// ============================================================
// 8. Markdown Section Updates
// ============================================================

function splitCustomNotes(markdown) {
  const first = markdown.indexOf(CUSTOM_NOTES);

  assert(first >= 0, "Missing CUSTOM_NOTES marker");

  assert(
    markdown.indexOf(
      CUSTOM_NOTES,
      first + CUSTOM_NOTES.length
    ) === -1,
    "Duplicate CUSTOM_NOTES marker"
  );

  return {
    managed: markdown.slice(0, first),
    custom: markdown.slice(first)
  };
}

function replaceSection(markdown, heading, content) {
  assert(
    typeof content === "string" && content.trim(),
    `Empty replacement: ${heading}`
  );

  assert(
    !/^#{1,2}\s/m.test(content),
    `Replacement cannot contain H1/H2 headings: ${heading}`
  );

  assert(
    !content.includes(CUSTOM_NOTES),
    "Replacement cannot contain CUSTOM_NOTES"
  );

  const lines = markdown.split(/\r?\n/);
  const target = `## ${heading}`;

  const indexes = lines
    .map((line, index) => line === target ? index : -1)
    .filter(index => index >= 0);

  assert(
    indexes.length === 1,
    `Missing or duplicate heading: ${heading}`
  );

  const start = indexes[0];

  let end = start + 1;

  while (
    end < lines.length &&
    !/^##\s/.test(lines[end])
  ) {
    end++;
  }

  lines.splice(
    start + 1,
    end - start - 1,
    "",
    content.trim(),
    ""
  );

  return lines.join("\n");
}

function updateMetadataRow(markdown, field, value) {
  const lines = markdown.split(/\r?\n/);
  const matchesField = line => line.startsWith("|") && line.split("|")[1]?.trim() === field;

  const indexes = lines
    .map((line, index) => matchesField(line) ? index : -1)
    .filter(index => index >= 0);

  assert(
    indexes.length === 1,
    `Missing or duplicate metadata field: ${field}`
  );

  lines[indexes[0]] =
    `| ${field} | ${markdownCell(value ?? "—")} |`;

  return lines.join("\n");
}

function appendChangeHistory(markdown, entry) {
  const lines = markdown.split(/\r?\n/);
  const heading = "## Change History";

  const indexes = lines
    .map((line, index) => line === heading ? index : -1)
    .filter(index => index >= 0);

  assert(
    indexes.length === 1,
    "Missing or duplicate Change History"
  );

  const start = indexes[0];

  let end = start + 1;

  while (end < lines.length && !/^##\s/.test(lines[end])) {
    end++;
  }

  assert(
    lines.slice(start, end).some(line =>
      line.startsWith("| Revision | Decision IDs |")
    ),
    "Invalid Change History table"
  );

  assert(
    !lines.slice(start, end).some(line =>
      line.includes("{{change_history_rows}}")
    ),
    "Unrendered Change History template"
  );

  const row = [
    entry.revision,
    entry.decision_ids.join(", "),
    entry.change,
    entry.reason,
    entry.source,
    entry.timestamp,
    entry.affected_phases.join(", ")
  ].map(markdownCell);

  let insertAt = end;

  while (
    insertAt > start &&
    lines[insertAt - 1].trim() === ""
  ) {
    insertAt--;
  }

  lines.splice(insertAt, 0, `| ${row.join(" | ")} |`);

  return lines.join("\n");
}

// ============================================================
// 9. Section ID Guards
// ============================================================

function validateSectionChanges(changes) {
  assert(Array.isArray(changes), "Invalid section_changes");

  for (const item of changes) {
    assert(isObject(item), "Invalid section change");

    assert(
      ["add", "remove", "reorder", "modify", "split", "merge",
        "migrate"].includes(item.operation),
      `Invalid section operation: ${item.operation}`
    );

    for (const id of [
      ...(item.previous_ids ?? []),
      ...(item.replacement_ids ?? [])
    ]) {
      assert(
        typeof id === "string" &&
        SECTION_ID_PATTERN.test(id) &&
        !/\s/.test(id),
        `Invalid section ID: ${id}`
      );
    }

    assert(
      typeof item.reason === "string" && item.reason.trim(),
      "Section change requires a reason"
    );
  }
}

// ============================================================
// 10. Downstream Invalidation
// ============================================================

function invalidateDownstream(state, phases, revision) {
  for (const phaseId of phases) {
    assert(
      /^(03|04|05|06|07|08)$/.test(phaseId),
      `Invalid downstream phase: ${phaseId}`
    );

    const phase = state.phases?.[phaseId];

    assert(phase, `Missing phase state: ${phaseId}`);

    if (!["PASSED", "SKIPPED", "IN_PROGRESS", "NEEDS_REVIEW"]
      .includes(phase.status)) {
      continue;
    }

    phase.status = "NEEDS_REVIEW";
    phase.invalidated_by_design_revision = revision;
  }
}

// ============================================================
// 11. State Synchronization
// ============================================================

function synchronizeState(
  state,
  changedIds,
  affectedIds,
  affectedPhases
) {
  state.design_revision += 1;

  const revision = state.design_revision;

  state.approval_revision = null;

  // Preserve published_revision.
  // Publishing is the workflow's responsibility.

  state.phases["02"].status = "NEEDS_REVIEW";

  for (const id of affectedIds) {
    const decision = state.design_decisions[id];

    decision.validation_stale = true;
    decision.review_required = true;

    if (changedIds.includes(id)) {
      decision.revision = revision;
    }
  }

  state.design_validation = {
    status: "STALE",
    design_revision: revision
  };

  invalidateDownstream(
    state,
    affectedPhases,
    revision
  );

  return revision;
}

// ============================================================
// 12. Atomic File Replacement
// ============================================================

function atomicWrite(file, content) {
  const temp = `${file}.${crypto.randomUUID()}.tmp`;

  try {
    fs.writeFileSync(temp, content, {
      encoding: "utf8",
      flag: "wx"
    });

    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) {
      fs.unlinkSync(temp);
    }
  }
}

function commitFiles(entries, root) {
  const journal = path.join(root, ".design-update-journal.json");

  assert(
    !fs.existsSync(journal),
    "Incomplete update journal exists; recovery required"
  );

  const transaction = entries.map(entry => ({
    file: path.relative(root, entry.file),
    original: fs.readFileSync(entry.file, "utf8"),
    next: entry.content
  }));

  fs.writeFileSync(
    journal,
    JSON.stringify(transaction),
    { encoding: "utf8", flag: "wx" }
  );

  try {
    for (const entry of entries) {
      atomicWrite(entry.file, entry.content);
    }

    fs.unlinkSync(journal);
  } catch (error) {
    let restored = true;

    for (const entry of transaction) {
      try {
        atomicWrite(
          path.join(root, entry.file),
          entry.original
        );
      } catch {
        restored = false;
      }
    }

    if (restored) fs.unlinkSync(journal);

    throw new Error(
      restored
        ? `Update rolled back: ${error.message}`
        : `Partial update; recovery required: ${journal}`
    );
  }
}

// ============================================================
// 13. Main
// ============================================================

function main() {
  const options = parseArgs(process.argv.slice(2));

  const root = options.stateDir
    ? path.resolve(options.stateDir)
    : path.resolve(options.root, "docs/homepage");

  const stateFile = path.join(root, "workflow-state.json");
  const tokensFile = path.join(root, "design-tokens.json");
  const artFile = path.join(root, "ART-DIRECTION.md");
  const lockFile = path.join(root, ".design-update.lock");

  if (options.init) {
    return initPhase02(root, stateFile, tokensFile, artFile, options.force);
  }

  let patch = {};
  if (options.payloadStdin) {
    patch = JSON.parse(fs.readFileSync(0, "utf8"));
  } else if (options.payload) {
    patch = JSON.parse(options.payload);
  } else if (options.patch) {
    patch = readJSON(path.resolve(options.patch));
  }

  assertSafeObject(patch);
  assert(isObject(patch), "Invalid patch");

  if (options.ensureInit) {
    initPhase02(root, stateFile, tokensFile, artFile, false);
  }

  const lock = fs.openSync(lockFile, "wx");

  try {
    const state = readJSON(stateFile);
    const tokens = readJSON(tokensFile);
    const originalArt = fs.readFileSync(artFile, "utf8");
    const preStateText = JSON.stringify(state, null, 2) + "\n";
    const preTokensText = JSON.stringify(tokens, null, 2) + "\n";

    assertRevision(state.design_revision, "design_revision");
    assertRevision(state.requirements_revision, "requirements_revision");

    if (patch.sync_requirements) {
      const p1 = state.phases?.["01"];
      assert(
        p1?.status === "PASSED" &&
        ["revision", "approved_revision", "published_revision"].every(k => p1[k] === p1.revision),
        "Phase 01 baseline is not ready for sync"
      );
      if (Object.hasOwn(patch, "expected_requirements_revision")) {
        assert(patch.expected_requirements_revision === p1.revision, "Requirements revision conflict");
      }
      state.requirements_revision = p1.revision;
      if (state.phases?.["02"]) state.phases["02"].requirements_revision = p1.revision;
      tokens.metadata.requirements_revision = p1.revision;
    } else if (Object.hasOwn(patch, "expected_requirements_revision")) {
      assert(
        patch.expected_requirements_revision === state.requirements_revision,
        "Requirements revision conflict"
      );
    }

    if (Object.hasOwn(patch, "expected_design_revision")) {
      assert(
        patch.expected_design_revision === state.design_revision,
        "Design revision conflict"
      );
    }

    assert(
      tokens.metadata?.requirements_revision === state.requirements_revision &&
      (tokens.metadata?.design_revision === state.design_revision || patch.sync_requirements),
      "Token artifact revision mismatch"
    );

    assert(
      state.phases?.["01"]?.status === "PASSED" &&
      ["revision", "approved_revision", "published_revision"].every(
        key => state.phases["01"][key] === state.requirements_revision
      ),
      "Phase 01 baseline is not ready"
    );

    assert(isObject(state.phases["02"]), "Missing Phase 02 state");
    assert(isObject(state.design_decisions), "Missing design_decisions");
    for (const id of DESIGN_IDS) {
      assert(isObject(state.design_decisions[id]), `Missing decision: ${id}`);
    }

    const hasDesignMutations = Boolean(
      (patch.token_operations && patch.token_operations.length) ||
      (patch.tokens_merge && Object.keys(patch.tokens_merge).length) ||
      (patch.section_updates && Object.keys(patch.section_updates).length) ||
      (patch.decision_updates && Object.keys(patch.decision_updates).length) ||
      (patch.section_changes && patch.section_changes.length)
    );

    const patchSource = (typeof patch.source === "string" && patch.source.trim())
      ? patch.source.trim()
      : (options.approve ? "user" : null);
    const patchReason = (typeof patch.reason === "string" && patch.reason.trim())
      ? patch.reason.trim()
      : (options.approve ? "User approval of Phase 02 baseline" : null);
    const patchChange = (typeof patch.change === "string" && patch.change.trim())
      ? patch.change.trim()
      : (options.approve ? "Baseline approved" : null);

    if (hasDesignMutations) {
      assert(patchSource, "Patch source is required");
      assert(patchReason, "Patch reason is required");
      assert(patchChange, "Patch change summary is required");
    }

    const changed = new Set();
    let { managed, custom } = splitCustomNotes(originalArt);

    if (patch.tokens_merge) {
      deepMergeTokens(tokens, patch.tokens_merge, changed);
    }

    for (const operation of patch.token_operations ?? []) {
      const result = applyTokenOperation(tokens, operation);
      if (result.changed) changed.add(result.owner);
    }

    for (const [id, body] of Object.entries(patch.section_updates ?? {})) {
      assert(Object.hasOwn(SECTION_HEADINGS, id), `Invalid section update: ${id}`);
      const next = replaceSection(managed, SECTION_HEADINGS[id], body);
      if (next !== managed) {
        managed = next;
        changed.add(id);
      }
    }

    for (const [id, update] of Object.entries(patch.decision_updates ?? {})) {
      if (updateDecision(state, id, update)) changed.add(id);
    }

    const sectionChanges = patch.section_changes ?? [];
    validateSectionChanges(sectionChanges);
    if (sectionChanges.length) changed.add("D07");

    // Non-revision state metadata (interview budget, deferred details, blockers, phase_status)
    let metaChanged = false;
    if (patch.increment_round) {
      state.design_interaction ??= { proposal_round: 0, pending_questions: [] };
      state.design_interaction.proposal_round = Number(state.design_interaction.proposal_round || 0) + 1;
      metaChanged = true;
    }
    if (Object.hasOwn(patch, "pending_questions")) {
      state.design_interaction ??= { proposal_round: 0, pending_questions: [] };
      state.design_interaction.pending_questions = patch.pending_questions;
      metaChanged = true;
    } else if (Array.isArray(patch.remove_question_ids)) {
      const rm = new Set(patch.remove_question_ids);
      state.design_interaction ??= { proposal_round: 0, pending_questions: [] };
      state.design_interaction.pending_questions = (state.design_interaction.pending_questions || [])
        .filter(q => !rm.has(q.question_id));
      metaChanged = true;
    }
    if (Object.hasOwn(patch, "deferred_design_details")) {
      state.deferred_design_details = patch.deferred_design_details;
      metaChanged = true;
    }
    if (Object.hasOwn(patch, "blockers")) {
      state.blockers = patch.blockers;
      metaChanged = true;
    }

    const timestamp = new Date().toISOString();
    let oldRevision = state.design_revision;
    let newRevision = state.design_revision;
    let changedIds = [];
    let affectedIds = [];
    let affectedPhases = [];

    if (changed.size > 0) {
      if (options.patch) {
        assert(Array.isArray(patch.affected_phases), "affected_phases must be explicitly supplied");
      }
      affectedPhases = unique(patch.affected_phases ?? []).sort();
      changedIds = [...changed].sort();
      affectedIds = collectAffectedDecisions(state, changedIds);

      const previousIssues = inspectReferences(readJSON(tokensFile));
      const nextIssues = inspectReferences(tokens);
      const existingIssueKeys = new Set(previousIssues.map(issue => JSON.stringify(issue)));
      const newIssues = nextIssues.filter(issue => !existingIssueKeys.has(JSON.stringify(issue)));
      assert(newIssues.length === 0, `New invalid token references: ${JSON.stringify(newIssues)}`);

      newRevision = synchronizeState(state, changedIds, affectedIds, affectedPhases);
      tokens.metadata.requirements_revision = state.requirements_revision;
      tokens.metadata.design_revision = newRevision;
      state.updated_at = timestamp;

      // Sync dependency_revisions on initial revision (0 -> 1) or for decisions explicitly updated in this patch
      for (const id of DESIGN_IDS) {
        const dec = state.design_decisions[id];
        const explicitlyUpdated = Object.hasOwn(patch.decision_updates ?? {}, id) && !Object.hasOwn(patch.decision_updates[id], "dependency_revisions");
        if (oldRevision === 0 || explicitlyUpdated) {
          dec.dependency_revisions = {};
          for (const dep of dec.depends_on || []) {
            dec.dependency_revisions[dep] = state.design_decisions[dep].revision;
          }
          if (oldRevision === 0 && dec.maturity === "COMPLETE") {
            dec.validation_stale = false;
            dec.review_required = false;
          }
        }
      }

      if (Array.isArray(state.design_interaction?.pending_questions)) {
        state.design_interaction.pending_questions =
          state.design_interaction.pending_questions.filter(question => {
            const ids = question.design_ids ?? (question.design_id ? [question.design_id] : []);
            return !ids.some(id => affectedIds.includes(id));
          });
      }

      if (sectionChanges.length) {
        const d07 = state.design_decisions.D07;
        d07.pending_section_changes = [
          ...(d07.pending_section_changes ?? []),
          ...sectionChanges.map(change => ({ ...clone(change), revision: newRevision }))
        ];
      }

      const historyEntry = {
        revision: newRevision,
        decision_ids: changedIds,
        change: patchChange,
        reason: patchReason,
        source: patchSource,
        timestamp,
        affected_phases: affectedPhases
      };
      state.design_change_history ??= [];
      state.design_change_history.push(historyEntry);
      managed = appendChangeHistory(managed, historyEntry);
    } else if (!metaChanged && !options.approve && !options.markPassed && !options.validateDraft && !options.validateTokens && !patch.sync_requirements) {
      return { status: "NO_CHANGE", design_revision: state.design_revision };
    }

    if (Object.hasOwn(patch, "pending_action")) {
      state.phases["02"].pending_action = patch.pending_action;
    }
    if (Object.hasOwn(patch, "phase_status")) {
      state.phases["02"].status = patch.phase_status;
    }

    if (options.approve) {
      assert(state.design_revision >= 1, "Cannot approve design_revision 0; supply design updates first");
      const promoted = [];
      for (const id of DESIGN_IDS) {
        const dec = state.design_decisions[id];
        if (dec.status === "PROPOSED") {
          dec.status = "CONFIRMED";
          dec.source = "user";
          promoted.push(id);
        }
        dec.validation_stale = false;
        dec.review_required = false;
        dec.pending_section_changes = [];
        dec.dependency_revisions = {};
        for (const dep of dec.depends_on || []) {
          dec.dependency_revisions[dep] = state.design_decisions[dep].revision;
        }
      }
      state.approval_revision = state.design_revision;
      state.phases["02"].approval_revision = state.design_revision;
      state.phases["02"].pending_action = null;
      if (options.markPassed) {
        state.published_revision = state.design_revision;
        state.phases["02"].published_revision = state.design_revision;
        state.phases["02"].status = "PASSED";
        state.next_available_phase = "03";
      } else if (!Object.hasOwn(patch, "phase_status")) {
        state.phases["02"].status = "IN_PROGRESS";
      }
      const approvalEntry = {
        revision: state.design_revision,
        decision_ids: promoted.length ? promoted : DESIGN_IDS,
        change: "APPROVAL",
        reason: patchReason || "Baseline approved",
        source: "user",
        timestamp,
        affected_phases: []
      };
      state.design_change_history ??= [];
      state.design_change_history.push(approvalEntry);
      managed = appendChangeHistory(managed, approvalEntry);
    }

    state.phases["02"].requirements_revision = state.requirements_revision;
    state.phases["02"].design_revision = state.design_revision;
    state.phases["02"].updated_at = timestamp;
    state.updated_at = timestamp;

    if (changed.size > 0 || metaChanged || options.approve || patch.project_name) {
      managed = syncArtTables(managed, state, patch.project_name || null);
    }
    managed = updateMetadataRow(managed, "Status", state.phases["02"].status);
    managed = updateMetadataRow(managed, "Requirements Revision", state.requirements_revision);
    managed = updateMetadataRow(managed, "Design Revision", state.design_revision);
    managed = updateMetadataRow(managed, "Approval Revision", state.approval_revision ?? "—");
    managed = updateMetadataRow(managed, "Published Revision", state.published_revision ?? "—");
    managed = updateMetadataRow(managed, "Last Updated", timestamp);

    const nextArt = managed + custom;
    assert(sha256(splitCustomNotes(nextArt).custom) === sha256(custom), "CUSTOM_NOTES integrity failure");

    const result = {
      status: options.dryRun ? "DRY_RUN" : "SUCCESS",
      previous_revision: oldRevision,
      design_revision: state.design_revision,
      requirements_revision: state.requirements_revision,
      approval_revision: state.approval_revision,
      published_revision: state.published_revision,
      phase_status: state.phases["02"].status,
      pending_action: state.phases["02"].pending_action ?? null,
      changed_decisions: changedIds,
      review_required: affectedIds,
      affected_phases: affectedPhases,
      pending_section_changes: sectionChanges.length,
      approval_invalidated: changed.size > 0 && !options.approve,
      published_revision_preserved: state.published_revision,
      validation_required: !options.markPassed,
      next_action: options.markPassed ? "PHASE_03_READY" : "REVIEW_AND_VALIDATE"
    };

    if (options.dryRun) return result;

    commitFiles([
      { file: tokensFile, content: JSON.stringify(tokens, null, 2) + "\n" },
      { file: artFile, content: nextArt },
      { file: stateFile, content: JSON.stringify(state, null, 2) + "\n" }
    ], root);

    if (options.validateTokens) {
      const val = runValidator(root, ["--tokens-only"]);
      result.validation = val.result;
      if (!val.ok) {
        commitFiles([
          { file: tokensFile, content: preTokensText },
          { file: artFile, content: originalArt },
          { file: stateFile, content: preStateText }
        ], root);
        const err = new Error(`Token validation failed (rolled back): ${JSON.stringify(val.result.errors)}`);
        err.validation = val.result;
        throw err;
      }
    }

    if (options.validateDraft) {
      const val = runValidator(root, ["--draft"]);
      result.validation = val.result;
      if (!val.ok) {
        commitFiles([
          { file: tokensFile, content: preTokensText },
          { file: artFile, content: originalArt },
          { file: stateFile, content: preStateText }
        ], root);
        const err = new Error(`Draft validation failed (rolled back): ${JSON.stringify(val.result.errors)}`);
        err.validation = val.result;
        throw err;
      }
    }

    if (options.markPassed) {
      const val = runValidator(root, []);
      result.validation = val.result;
      if (!val.ok) {
        commitFiles([
          { file: tokensFile, content: preTokensText },
          { file: artFile, content: originalArt },
          { file: stateFile, content: preStateText }
        ], root);
        const err = new Error(`Final Gate B failed: ${JSON.stringify(val.result.errors)}`);
        err.validation = val.result;
        throw err;
      }
      result.next_available_phase = "03";
    }

    return result;
  } finally {
    fs.closeSync(lock);
    if (fs.existsSync(lockFile)) fs.unlinkSync(lockFile);
  }
}

try {
  console.log(JSON.stringify(main()));
} catch (error) {
  console.log(JSON.stringify({
    status: "ERROR",
    message: error.message
  }));

  process.exitCode = 1;
}
