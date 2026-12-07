#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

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
    patch: null,
    dryRun: false
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--root":
        options.root = args[++i];
        break;

      case "--patch":
        options.patch = args[++i];
        break;

      case "--dry-run":
        options.dryRun = true;
        break;

      default:
        throw new Error(`Unknown argument: ${args[i]}`);
    }
  }

  assert(options.root, "--root requires a value");
  assert(options.patch, "--patch is required");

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
    "deferred_details"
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

  const root = path.resolve(options.root, "docs/homepage");

  const stateFile = path.join(root, "workflow-state.json");
  const tokensFile = path.join(root, "design-tokens.json");
  const artFile = path.join(root, "ART-DIRECTION.md");
  const lockFile = path.join(root, ".design-update.lock");

  const patch = readJSON(path.resolve(options.patch));

  assertSafeObject(patch);

  assert(isObject(patch), "Invalid patch");

  const lock = fs.openSync(lockFile, "wx");

  try {
    const state = readJSON(stateFile);
    const tokens = readJSON(tokensFile);
    const originalArt = fs.readFileSync(artFile, "utf8");

    // Revision preconditions

    assertRevision(
      state.design_revision,
      "design_revision"
    );

    assertRevision(
      state.requirements_revision,
      "requirements_revision"
    );

    assert(
      patch.expected_design_revision === state.design_revision,
      "Design revision conflict"
    );

    assert(
      patch.expected_requirements_revision ===
        state.requirements_revision,
      "Requirements revision conflict"
    );

    assert(
      tokens.metadata?.requirements_revision ===
        state.requirements_revision &&
      tokens.metadata?.design_revision ===
        state.design_revision,
      "Token artifact revision mismatch"
    );

    assert(
      state.phases?.["01"]?.status === "PASSED" &&
      ["revision", "approved_revision", "published_revision"].every(
        key => state.phases["01"][key] === state.requirements_revision
      ),
      "Phase 01 baseline is not ready"
    );

    assert(
      isObject(state.phases["02"]),
      "Missing Phase 02 state"
    );

    assert(
      isObject(state.design_decisions),
      "Missing design_decisions"
    );

    for (const id of DESIGN_IDS) {
      assert(
        isObject(state.design_decisions[id]),
        `Missing decision: ${id}`
      );
    }

    assert(
      typeof patch.source === "string" && patch.source.trim(),
      "Patch source is required"
    );

    assert(
      typeof patch.reason === "string" && patch.reason.trim(),
      "Patch reason is required"
    );

    assert(
      typeof patch.change === "string" && patch.change.trim(),
      "Patch change summary is required"
    );

    const changed = new Set();

    let { managed, custom } =
      splitCustomNotes(originalArt);

    // Token operations

    for (const operation of patch.token_operations ?? []) {
      const result = applyTokenOperation(tokens, operation);

      if (result.changed) {
        changed.add(result.owner);
      }
    }

    // Markdown section operations

    for (const [id, body] of Object.entries(
      patch.section_updates ?? {}
    )) {
      assert(
        Object.hasOwn(SECTION_HEADINGS, id),
        `Invalid section update: ${id}`
      );

      const next = replaceSection(
        managed,
        SECTION_HEADINGS[id],
        body
      );

      if (next !== managed) {
        managed = next;
        changed.add(id);
      }
    }

    // Decision metadata updates

    for (const [id, update] of Object.entries(
      patch.decision_updates ?? {}
    )) {
      if (updateDecision(state, id, update)) {
        changed.add(id);
      }
    }

    // Section changes are review requests.
    // Wireframe generation belongs to the Agent.

    const sectionChanges = patch.section_changes ?? [];

    validateSectionChanges(sectionChanges);

    if (sectionChanges.length) {
      changed.add("D07");
    }

    // No-op detection

    if (!changed.size) {
      return {
        status: "NO_CHANGE",
        design_revision: state.design_revision
      };
    }

    // Resolve actual downstream impact supplied by Agent.

    assert(
      Array.isArray(patch.affected_phases),
      "affected_phases must be explicitly supplied"
    );

    const affectedPhases = unique(
      patch.affected_phases
    ).sort();

    const changedIds = [...changed].sort();

    const affectedIds = collectAffectedDecisions(
      state,
      changedIds
    );

    // Reject newly introduced dangling references.
    // Existing draft issues may remain for later resolution.

    const previousIssues = inspectReferences(
      readJSON(tokensFile)
    );

    const nextIssues = inspectReferences(tokens);

    const existingIssueKeys = new Set(
      previousIssues.map(issue => JSON.stringify(issue))
    );

    const newIssues = nextIssues.filter(issue =>
      !existingIssueKeys.has(JSON.stringify(issue))
    );

    assert(
      newIssues.length === 0,
      `New invalid token references: ${JSON.stringify(newIssues)}`
    );

    const oldRevision = state.design_revision;

    const newRevision = synchronizeState(
      state,
      changedIds,
      affectedIds,
      affectedPhases
    );

    tokens.metadata.requirements_revision =
      state.requirements_revision;

    tokens.metadata.design_revision = newRevision;

    const timestamp = new Date().toISOString();

    state.updated_at = timestamp;

    // Pending questions may no longer match changed decisions.

    if (
      Array.isArray(state.design_interaction?.pending_questions)
    ) {
      state.design_interaction.pending_questions =
        state.design_interaction.pending_questions.filter(
          question => {
            const ids = question.design_ids ??
              (question.design_id ? [question.design_id] : []);

            return !ids.some(id => affectedIds.includes(id));
          }
        );
    }

    // Store pending layout changes without modifying SVGs.

    if (sectionChanges.length) {
      const d07 = state.design_decisions.D07;

      d07.pending_section_changes = [
        ...(d07.pending_section_changes ?? []),
        ...sectionChanges.map(change => ({
          ...clone(change),
          revision: newRevision
        }))
      ];
    }

    // Canonical history entry.

    const historyEntry = {
      revision: newRevision,
      decision_ids: changedIds,
      change: patch.change,
      reason: patch.reason,
      source: patch.source,
      timestamp,
      affected_phases: affectedPhases
    };

    state.design_change_history ??= [];
    state.design_change_history.push(historyEntry);

    // Synchronize document metadata.

    managed = updateMetadataRow(
      managed, "Status", "NEEDS_REVIEW"
    );

    managed = updateMetadataRow(
      managed,
      "Requirements Revision",
      state.requirements_revision
    );

    managed = updateMetadataRow(
      managed,
      "Design Revision",
      newRevision
    );

    managed = updateMetadataRow(
      managed,
      "Approval Revision",
      state.approval_revision
    );

    managed = updateMetadataRow(
      managed,
      "Published Revision",
      state.published_revision
    );

    managed = updateMetadataRow(
      managed,
      "Last Updated",
      timestamp
    );

    managed = appendChangeHistory(
      managed,
      historyEntry
    );

    const nextArt = managed + custom;

    assert(
      sha256(splitCustomNotes(nextArt).custom) ===
        sha256(custom),
      "CUSTOM_NOTES integrity failure"
    );

    const result = {
      status: options.dryRun
        ? "DRY_RUN"
        : "SUCCESS",

      previous_revision: oldRevision,
      design_revision: newRevision,
      changed_decisions: changedIds,
      review_required: affectedIds,
      affected_phases: affectedPhases,

      pending_section_changes: sectionChanges.length,

      approval_invalidated: true,
      published_revision_preserved: state.published_revision,

      validation_required: true,
      next_action: "REVIEW_AND_VALIDATE"
    };

    if (options.dryRun) {
      return result;
    }

    commitFiles([
      {
        file: tokensFile,
        content: JSON.stringify(tokens, null, 2) + "\n"
      },
      {
        file: artFile,
        content: nextArt
      },
      {
        file: stateFile,
        content: JSON.stringify(state, null, 2) + "\n"
      }
    ], root);

    return result;

  } finally {
    fs.closeSync(lock);
    fs.unlinkSync(lockFile);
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
