#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const DESIGN_IDS = Array.from(
  { length: 8 },
  (_, i) => `D${String(i + 1).padStart(2, "0")}`
);

const DEPENDENCIES = {
  D01: [], D02: ["D01"], D03: ["D01", "D02"], D04: ["D01", "D02"],
  D05: ["D02"], D06: ["D02"], D07: ["D04", "D05", "D06"],
  D08: ["D02", "D03", "D04", "D05", "D06", "D07"]
};

const SECTION_ID_PATTERN =
  /^SEC-[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/;

const HEX_PATTERN =
  /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const RESOLVED_STATUSES = new Set([
  "CLEAR",
  "CONFIRMED",
  "DELEGATED"
]);

const IMAGE_FORMATS = {
  ".webp": "webp",
  ".png": "png",
  ".jpg": "jpeg",
  ".jpeg": "jpeg"
};

const CONTRAST_THRESHOLDS = {
  "normal-text": 4.5,
  "large-text": 3,
  "non-text-ui": 3
};

const REQUIRED_COLORS = [
  "primary", "secondary", "accent",
  "background", "surface", "text",
  "text_muted", "border"
];

const REQUIRED_TYPE_ROLES = [
  "display", "h1", "h2", "h3", "body", "caption", "button"
];

const BREAKPOINTS = [
  "mobile", "tablet", "desktop"
];

const args = process.argv.slice(2);
const tokensOnly = args.includes("--tokens-only");
const draftMode = args.includes("--draft");
const root = path.resolve(args.find(arg => arg !== "--tokens-only" && arg !== "--draft") || "docs/homepage");

const errors = [];
const warnings = [];
const contrastResults = [];

const fail = (code, target, message) =>
  errors.push({ code, target, message });

const warn = (code, target, message) =>
  warnings.push({ code, target, message });

const object = value =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const nonEmpty = value =>
  typeof value === "string" &&
  value.trim().length > 0;

const positive = value =>
  Number.isFinite(value) && value > 0;

const nonNegative = value =>
  Number.isFinite(value) && value >= 0;

const validRevision = value =>
  Number.isInteger(value) && value >= 0;

function safePath(relativePath) {
  if (!nonEmpty(relativePath) ||
      path.isAbsolute(relativePath)) {
    throw new Error("Expected a relative artifact path");
  }

  const resolved = path.resolve(root, relativePath);
  const relative = path.relative(root, resolved);

  if (relative === ".." ||
      relative.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relative)) {
    throw new Error("Artifact path escapes project root");
  }

  if (fs.existsSync(resolved)) {
    const realRoot = fs.realpathSync(root);
    const realFile = fs.realpathSync(resolved);
    const realRelative = path.relative(realRoot, realFile);

    if (realRelative === ".." ||
        realRelative.startsWith(`..${path.sep}`)) {
      throw new Error("Symlink escapes project root");
    }
  }

  return resolved;
}

function readFile(relativePath) {
  try {
    const file = safePath(relativePath);

    if (!fs.statSync(file).isFile()) {
      throw new Error("Not a regular file");
    }

    const data = fs.readFileSync(file);

    if (!data.length) {
      throw new Error("Empty artifact");
    }

    return data;
  } catch (error) {
    fail("ARTIFACT_ERROR", relativePath, error.message);
    return null;
  }
}

function readJSON(relativePath) {
  const data = readFile(relativePath);
  if (!data) return null;

  try {
    const value = JSON.parse(data.toString("utf8"));

    if (!object(value)) {
      throw new Error("Expected a JSON object");
    }

    return value;
  } catch (error) {
    fail("INVALID_JSON", relativePath, error.message);
    return null;
  }
}

function luminance(hex) {
  if (typeof hex !== "string" ||
      !HEX_PATTERN.test(hex)) {
    throw new Error(`Invalid opaque HEX: ${hex}`);
  }

  let value = hex.slice(1);

  if (value.length === 3) {
    value = [...value].map(c => c + c).join("");
  }

  const channels = value.match(/.{2}/g)
    .map(channel => parseInt(channel, 16) / 255)
    .map(channel =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    );

  return (
    channels[0] * 0.2126 +
    channels[1] * 0.7152 +
    channels[2] * 0.0722
  );
}

function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);

  return (
    (Math.max(a, b) + 0.05) /
    (Math.min(a, b) + 0.05)
  );
}

function getToken(source, reference, visited = new Set()) {
  if (!nonEmpty(reference) || !reference.startsWith("#/colors/")) return undefined;
  if (visited.has(reference)) return undefined;
  visited.add(reference);

  const val = reference.slice("#/colors/".length).split("/").reduce(
    (value, key) =>
      object(value) && Object.hasOwn(value, key)
        ? value[key]
        : undefined,
    source
  );
  if (typeof val === "string" && val.startsWith("#/colors/")) {
    return getToken(source, val, visited);
  }
  return val;
}

function validateContrast(colors) {
  const pairs = colors.contrast_pairs;

  if (!Array.isArray(pairs) || !pairs.length) {
    fail(
      "MISSING_CONTRAST_PAIRS",
      "colors.contrast_pairs",
      "Contrast pairs are required"
    );
    return;
  }

  const ids = new Set();

  for (const pair of pairs) {
    if (!object(pair) || !nonEmpty(pair.id)) {
      fail("INVALID_CONTRAST_PAIR", "colors", "Invalid pair");
      continue;
    }

    if (ids.has(pair.id)) {
      fail("DUPLICATE_CONTRAST_ID", pair.id, "Duplicate ID");
      continue;
    }

    ids.add(pair.id);

    const foreground = getToken(colors, pair.foreground);
    const background = getToken(colors, pair.background);
    const threshold = CONTRAST_THRESHOLDS[pair.type];

    if (!Object.hasOwn(CONTRAST_THRESHOLDS, pair.type)) {
      fail("INVALID_CONTRAST_TYPE", pair.id, pair.type);
      continue;
    }

    try {
      const ratio = contrastRatio(foreground, background);

      if (ratio < threshold) {
        contrastResults.push({
          id: pair.id,
          ratio,
          required: threshold,
          status: "FAIL"
        });

        fail(
          "CONTRAST_FAILURE",
          pair.id,
          `${ratio.toFixed(4)} < ${threshold}`
        );
      }
    } catch (error) {
      fail("INVALID_CONTRAST_COLOR", pair.id, error.message);
    }
  }

  const requiredPairs = [
    ["text", "background"],
    ["text", "surface"],
    ["text_muted", "background"],
    ["text_on_primary", "primary"]
  ];

  for (const [foreground, background] of requiredPairs) {
    const exists = pairs.some(pair =>
      pair?.foreground === `#/colors/${foreground}` &&
      pair?.background === `#/colors/${background}` &&
      pair?.type === "normal-text"
    );

    if (!exists) {
      fail(
        "REQUIRED_CONTRAST_PAIR_MISSING",
        `${foreground}/${background}`,
        "Required color pair not declared"
      );
    }
  }
}

function validateTokens(tokens) {
  if (!tokens) return;

  if (tokens.schema_version !== "1.0.0") {
    fail("SCHEMA_VERSION", "design-tokens.json", "Unsupported schema");
  }

  if (!validRevision(tokens.metadata?.design_revision)) {
    fail("INVALID_REVISION", "metadata.design_revision", "Invalid revision");
  }

  const colors = tokens.colors;

  if (!object(colors)) {
    fail("MISSING_COLORS", "D03", "Missing colors");
  } else {
    for (const key of REQUIRED_COLORS) {
      if (!HEX_PATTERN.test(colors[key] ?? "")) {
        fail("INVALID_COLOR", `colors.${key}`, "Expected HEX");
      }
    }

    validateContrast(colors);
  }

  const typography = tokens.typography;

  if (!object(typography)) {
    fail("MISSING_TYPOGRAPHY", "D04", "Missing typography");
  } else {
    const families = typography.families || {};

    for (const key of ["heading", "body"]) {
      const font = families[key];

      if (!object(font) ||
          !nonEmpty(font.family) ||
          !Array.isArray(font.fallbacks) ||
          !font.fallbacks.length ||
          !font.fallbacks.every(nonEmpty) ||
          !nonEmpty(font.source_ref) ||
          !nonEmpty(font.license_ref) ||
          !Array.isArray(font.supported_languages) ||
          !font.supported_languages.length) {
        fail(
          "INVALID_FONT",
          `typography.families.${key}`,
          "Incomplete font metadata"
        );
      }
    }

    for (const role of REQUIRED_TYPE_ROLES) {
      const token = typography.scale?.[role];

      if (!object(token) ||
          !["#/typography/families/heading", "#/typography/families/body"].includes(token.family_ref) ||
          !positive(token.size) ||
          !Number.isInteger(token.weight) ||
          token.weight < 100 ||
          token.weight > 900 ||
          !positive(token.line_height)) {
        fail(
          "INVALID_TYPE_TOKEN",
          `typography.scale.${role}`,
          "Invalid typography values"
        );
      }
    }
  }

  const layout = tokens.layout;

  if (!object(layout)) {
    fail("MISSING_LAYOUT", "D05", "Missing layout");
    return;
  }

  let previous = -1;

  for (const key of BREAKPOINTS) {
    const value = layout.breakpoints?.[key];
    const columns = layout.grid?.columns?.[key];

    if (!Number.isInteger(value) ||
        value < 0 ||
        value <= previous) {
      fail(
        "INVALID_BREAKPOINT",
        `layout.breakpoints.${key}`,
        "Breakpoints must be ascending integers"
      );
    }

    previous = Number.isInteger(value) ? value : previous;

    if (!Number.isInteger(columns) ||
        columns < 1 ||
        !nonNegative(layout.grid?.gutter?.[key])) {
      fail("INVALID_GRID", `layout.grid.${key}`, "Invalid grid");
    }

    if (!nonNegative(layout.container?.padding_inline?.[key])) {
      fail(
        "INVALID_CONTAINER_PADDING",
        key,
        "Expected non-negative padding"
      );
    }
  }

  if (!positive(layout.container?.max_width)) {
    fail("INVALID_CONTAINER", "layout.container", "Invalid width");
  }

  if (!object(layout.spacing) ||
      !Object.keys(layout.spacing).length ||
      !Object.values(layout.spacing).every(nonNegative)) {
    fail("INVALID_SPACING", "layout.spacing", "Invalid scale");
  }

  for (const key of ["mobile", "desktop"]) {
    if (!nonNegative(layout.section_spacing?.[key])) {
      fail("INVALID_SECTION_SPACING", key, "Invalid spacing");
    }
  }

  if (!nonEmpty(layout.media?.overflow)) {
    fail("MISSING_OVERFLOW_POLICY", "layout.media", "Missing rule");
  }
}

function validateSVG(relativePath) {
  const data = readFile(relativePath);
  if (!data) return null;

  const svg = data.toString("utf8");

  if (!/<svg(?:\s|>)/i.test(svg) ||
      !/<\/svg>\s*$/i.test(svg)) {
    fail("INVALID_SVG", relativePath, "Missing SVG root");
    return null;
  }

  if (/<(?:script|foreignObject|iframe|object|embed)\b/i.test(svg) ||
      /<!DOCTYPE|<!ENTITY/i.test(svg) ||
      /\bon[a-z]+\s*=/i.test(svg)) {
    fail("UNSAFE_SVG", relativePath, "Unsupported active content");
  }

  if (/(?:href|src)\s*=\s*["']\s*(?!#)[^"']+/i.test(svg) ||
      /url\(\s*["']?(?!#)/i.test(svg) ||
      /@import\b/i.test(svg)) {
    fail("EXTERNAL_SVG_RESOURCE", relativePath, "External resource");
  }

  const opening = svg.match(/<svg\b[^>]*>/i)?.[0] || "";

  const attr = (name) =>
    opening.match(
      new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, "i")
    )?.[1];

  const width = Number((attr("width") || "").replace(/px$/, ""));
  const height = Number((attr("height") || "").replace(/px$/, ""));

  const viewBox = (attr("viewBox") || "")
    .trim().split(/[\s,]+/).map(Number);

  if (!positive(width) ||
      !positive(height) ||
      viewBox.length !== 4 ||
      !viewBox.every(Number.isFinite) ||
      !positive(viewBox[2]) ||
      !positive(viewBox[3])) {
    fail("INVALID_SVG_DIMENSIONS", relativePath, "Invalid dimensions");
  }

  const ids = [
    ...svg.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)
  ].map(match => match[1]);

  if (new Set(ids).size !== ids.length) {
    fail("DUPLICATE_SVG_ID", relativePath, "Duplicate XML IDs");
  }

  const sections = [
    ...svg.matchAll(/<g\b[^>]*\bid\s*=\s*["']([^"']+)["'][^>]*>/gi)
  ].map(match => match[1])
    .filter(id => /^sec[-_]/i.test(id));

  if (!sections.length) {
    fail("NO_SECTION_IDS", relativePath, "Missing section groups");
  }

  for (const id of sections) {
    if (!SECTION_ID_PATTERN.test(id)) {
      fail("INVALID_SECTION_ID", relativePath, id);
    }
  }

  warn(
    "SVG_RENDER_REVIEW_REQUIRED",
    relativePath,
    "Regex checks do not prove XML validity or visual rendering"
  );

  return { sections, width, height };
}

function sameArray(a, b) {
  return a.length === b.length &&
    a.every((value, index) => value === b[index]);
}

function validateSections(desktop, mobile, metadata) {
  if (!desktop || !mobile) return;

  const exceptions = metadata?.responsive_exceptions || {};
  const retired = metadata?.retired_section_ids || [];

  const omitted = exceptions.mobile_omitted_ids || [];
  const mobileOnly = exceptions.mobile_only_ids || [];
  const reordered = exceptions.mobile_order;

  if (![omitted, mobileOnly, retired].every(Array.isArray)) {
    fail("INVALID_SECTION_METADATA", "D07", "Expected ID arrays");
    return;
  }

  for (const id of retired) {
    if (desktop.sections.includes(id) ||
        mobile.sections.includes(id)) {
      fail("RETIRED_SECTION_REUSED", id, "Retired ID is active");
    }
  }

  const expected = desktop.sections
    .filter(id => !omitted.includes(id))
    .concat(mobileOnly);

  const actual = mobile.sections;

  if (!sameArray([...expected].sort(), [...actual].sort())) {
    fail(
      "SECTION_SET_MISMATCH",
      "D07",
      "Desktop/mobile section inventories differ"
    );
  }

  if (reordered !== undefined) {
    if (!Array.isArray(reordered) ||
        !sameArray(reordered, actual)) {
      fail("SECTION_ORDER_MISMATCH", "D07", "Invalid mobile order");
    }
  } else if (!sameArray(expected, actual)) {
    fail("SECTION_ORDER_MISMATCH", "D07", "Unexpected mobile order");
  }

  if (omitted.length || mobileOnly.length || reordered) {
    warn(
      "RESPONSIVE_EXCEPTION_REVIEW",
      "D07",
      "Verify exceptions are explicitly authorized"
    );
  }
}

function inspectImage(buffer) {
  // PNG
  if (buffer.length >= 33 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      ) &&
      buffer.toString("ascii", 12, 16) === "IHDR") {
    return {
      format: "png",
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20)
    };
  }

  // WebP
  if (buffer.length >= 30 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP") {
    const type = buffer.toString("ascii", 12, 16);

    if (type === "VP8X") {
      if (buffer[20] & 0x02) {
        throw new Error("Animated WebP is not permitted");
      }

      return {
        format: "webp",
        width: buffer.readUIntLE(24, 3) + 1,
        height: buffer.readUIntLE(27, 3) + 1
      };
    }

    if (type === "VP8 " &&
        buffer[23] === 0x9d &&
        buffer[24] === 0x01 &&
        buffer[25] === 0x2a) {
      return {
        format: "webp",
        width: buffer.readUInt16LE(26) & 0x3fff,
        height: buffer.readUInt16LE(28) & 0x3fff
      };
    }

    if (type === "VP8L" && buffer[20] === 0x2f) {
      const bits = buffer.readUInt32LE(21);

      return {
        format: "webp",
        width: (bits & 0x3fff) + 1,
        height: ((bits >>> 14) & 0x3fff) + 1
      };
    }
  }

  // JPEG
  if (buffer.length >= 4 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8) {
    let offset = 2;

    const sofMarkers = new Set([
      0xc0, 0xc1, 0xc2, 0xc3,
      0xc5, 0xc6, 0xc7,
      0xc9, 0xca, 0xcb,
      0xcd, 0xce, 0xcf
    ]);

    while (offset + 4 <= buffer.length) {
      if (buffer[offset++] !== 0xff) break;

      while (buffer[offset] === 0xff) offset++;

      const marker = buffer[offset++];

      if (marker === 0xda || marker === 0xd9) break;

      if (marker === 0x01 ||
          (marker >= 0xd0 && marker <= 0xd7)) {
        continue;
      }

      if (offset + 2 > buffer.length) break;

      const length = buffer.readUInt16BE(offset);

      if (length < 2 || offset + length > buffer.length) break;

      if (sofMarkers.has(marker) && length >= 8) {
        return {
          format: "jpeg",
          width: buffer.readUInt16BE(offset + 5),
          height: buffer.readUInt16BE(offset + 3)
        };
      }

      offset += length;
    }
  }

  throw new Error("Invalid or unsupported image header");
}

function validateStyleframes(previews, sectionIds) {
  if (!object(previews)) {
    fail("MISSING_STYLEFRAMES", "D08", "Missing preview metadata");
    return;
  }

  for (const key of ["hero", "key_section"]) {
    const preview = previews[key];

    if (!object(preview) || !nonEmpty(preview.path)) {
      fail("MISSING_PREVIEW", key, "Missing artifact reference");
      continue;
    }

    if (!sectionIds.includes(preview.section_id)) {
      fail(
        "ORPHAN_STYLEFRAME",
        key,
        preview.section_id || "Missing section ID"
      );
    }

    const extension = path.extname(preview.path).toLowerCase();

    if (!Object.hasOwn(IMAGE_FORMATS, extension)) {
      fail("UNSUPPORTED_IMAGE_FORMAT", key, extension);
      continue;
    }

    const data = readFile(preview.path);
    if (!data) continue;

    try {
      const image = inspectImage(data);

      if (image.format !== IMAGE_FORMATS[extension]) {
        fail("IMAGE_FORMAT_MISMATCH", key, preview.path);
      }

      if (!positive(image.width) ||
          !positive(image.height) ||
          image.width !== preview.width ||
          image.height !== preview.height) {
        fail("IMAGE_DIMENSION_MISMATCH", key, preview.path);
      }

      warn(
        "IMAGE_DECODE_REVIEW_REQUIRED",
        key,
        "Full image decoding and static-frame verification required"
      );
    } catch (error) {
      fail("INVALID_IMAGE", key, error.message);
    }
  }

  if (previews.hero && previews.key_section) {
    if (previews.hero.section_id === previews.key_section.section_id ||
        previews.hero.path === previews.key_section.path) {
      fail("DUPLICATE_STYLEFRAME", "D08", "Previews must be distinct");
    }
  }
}

function canonicalReferences(id, decision) {
  switch (id) {
    case "D01": return ["ART-DIRECTION.md#d01-brand-direction"];
    case "D02": return ["ART-DIRECTION.md#d02-visual-concept"];
    case "D03": return ["design-tokens.json#/colors"];
    case "D04": return ["design-tokens.json#/typography"];
    case "D05": return ["design-tokens.json#/layout"];
    case "D06": return ["ART-DIRECTION.md#d06-visual-asset-direction"];
    case "D07": return [
      decision.artifacts?.desktop || "wireframes/desktop.svg",
      decision.artifacts?.mobile || "wireframes/mobile.svg"
    ];
    case "D08": return [
      decision.previews?.hero?.path,
      decision.previews?.key_section?.path,
      "ART-DIRECTION.md#d08-motion-direction"
    ];
  }
}

function validateDecisions(state) {
  const decisions = state.design_decisions;

  if (!object(decisions)) {
    fail("MISSING_DESIGN_DECISIONS", "state", "Missing decisions");
    return;
  }

  for (const id of DESIGN_IDS) {
    const decision = decisions[id];

    if (!object(decision)) {
      fail("MISSING_DECISION", id, "Required decision missing");
      continue;
    }

    if (!draftMode && (decision.review_required || decision.validation_stale || decision.pending_section_changes?.length)) {
      fail("STALE_DECISION", id, "Review affected artifacts and reconcile pending changes");
    }

    if (decision.maturity !== "COMPLETE") {
      fail("INCOMPLETE_DECISION", id, "Expected COMPLETE");
    }

    const allowedStatuses = draftMode
      ? new Set([...RESOLVED_STATUSES, "PROPOSED", "ASSUMED"])
      : RESOLVED_STATUSES;
    if (!allowedStatuses.has(decision.status)) {
      fail("UNRESOLVED_DECISION", id, decision.status);
    }

    if (decision.status === "DELEGATED" &&
        !nonEmpty(decision.delegated_scope) &&
        !(Array.isArray(decision.delegated_scope) &&
          decision.delegated_scope.length)) {
      fail("INVALID_DELEGATION", id, "Missing delegated scope");
    }

    if (!validRevision(decision.revision) ||
        decision.revision > state.design_revision) {
      fail("INVALID_DECISION_REVISION", id, "Invalid revision");
    }

    const references = Array.isArray(decision.value_ref)
      ? decision.value_ref
      : [decision.value_ref];

    const requiredRefs = canonicalReferences(id, decision);
    if (!references.length || !references.every(nonEmpty)) {
      fail("MISSING_VALUE_REFERENCE", id, "Missing canonical reference");
    } else if (!requiredRefs.every(ref => references.includes(ref))) {
      fail("INVALID_VALUE_REFERENCE", id, "Expected references to the decision's canonical artifacts");
    } else {
      // Canonical artifacts are opened by the token, direction, SVG and image checks.
      for (const ref of references.filter(ref => !requiredRefs.includes(ref))) {
        readFile(ref.split("#")[0]);
      }
    }

    const dependencies = decision.depends_on;
    if (!Array.isArray(dependencies) ||
        !DEPENDENCIES[id].every(dep => dependencies.includes(dep))) {
      fail("MISSING_DEPENDENCIES", id, "Record dependencies from the design matrix");
      continue;
    }

    for (const dependency of dependencies) {
      const dependencyDecision = decisions[dependency];

      if (!dependencyDecision ||
          dependencyDecision.maturity !== "COMPLETE") {
        fail("UNRESOLVED_DEPENDENCY", id, dependency);
      } else if (
        decision.dependency_revisions?.[dependency] !==
        dependencyDecision.revision
      ) {
        fail("STALE_DEPENDENCY", id, dependency);
      }
    }
  }
}

function validateState(state) {
  if (!state) return;

  for (const field of ["requirements_revision", "design_revision"]) {
    if (!validRevision(state[field])) {
      fail("INVALID_REVISION", field, "Expected integer revision");
    }
  }

  const baseline = state.phases?.["01"];
  if (baseline?.status !== "PASSED" ||
      !["revision", "approved_revision", "published_revision"].every(
        key => baseline?.[key] === state.requirements_revision)) {
    fail("STALE_REQUIREMENTS", "state", "Expected the current approved and published Phase 01 revision");
  }

  if (!draftMode && state.approval_revision !== state.design_revision) {
    fail("APPROVAL_REQUIRED", "state", "Current revision not approved");
  }

  if ((state.blockers || []).some(item => item.status === "OPEN")) {
    fail("OPEN_BLOCKERS", "state", "Unresolved blockers exist");
  }

  validateDecisions(state);

  for (const detail of state.deferred_design_details || []) {
    if (!object(detail) ||
        !DESIGN_IDS.includes(detail.parent_id) ||
        !nonEmpty(detail.reason) ||
        !nonEmpty(detail.resolution_deadline) ||
        detail.blocks_phase_03 !== false) {
      fail("INVALID_DEFERRED_DETAIL", "state", "Invalid deferral");
    }
  }
}

function main() {
  if (tokensOnly) {
    validateTokens(readJSON("design-tokens.json"));
    console.log(JSON.stringify({
      status: errors.length ? "FAIL" : "TOKENS_VALIDATED",
      errors, warnings, failed_contrast_pairs: contrastResults
    }));
    process.exitCode = errors.length ? 1 : 0;
    return;
  }

  const state = readJSON("workflow-state.json");
  readFile("REQUIREMENTS.md");
  const tokens = readJSON("design-tokens.json");
  const direction = readFile("ART-DIRECTION.md");

  validateTokens(tokens);
  validateState(state);

  if (direction &&
      /\{\{[^{}\n]+\}\}/.test(direction.toString("utf8"))) {
    fail(
      "UNRESOLVED_PLACEHOLDER",
      "ART-DIRECTION.md",
      "Template placeholders remain"
    );
  }

  if (state) {
    const d07 = state.design_decisions?.D07;
    const d08 = state.design_decisions?.D08;

    if (tokens &&
        (tokens.metadata?.design_revision !== state.design_revision ||
         tokens.metadata?.requirements_revision !== state.requirements_revision)) {
      fail("INVALID_TOKEN_REVISION", "tokens", "Token metadata differs from workflow state");
    }

    const desktop = validateSVG(
      d07?.artifacts?.desktop || "wireframes/desktop.svg"
    );

    const mobile = validateSVG(
      d07?.artifacts?.mobile || "wireframes/mobile.svg"
    );

    validateSections(desktop, mobile, d07);

    validateStyleframes(
      d08?.previews,
      desktop?.sections || []
    );
  }

  warn(
    "MANUAL_GATE_REQUIRED",
    "Phase 02",
    "Verify approval evidence, Phase 01, visual quality, licenses, deferred deadlines and required content"
  );

  const status = errors.length
    ? "FAIL"
    : (draftMode ? "DRAFT_VALIDATED" : "PASS_WITH_REVIEW");

  const result = {
    status,
    mode: draftMode ? "draft" : "final",
    design_revision: state?.design_revision ?? null,
    summary: {
      errors: errors.length,
      warnings: warnings.length
    },
    errors,
    warnings,
    failed_contrast_pairs: contrastResults
  };

  console.log(JSON.stringify(result));

  process.exitCode = errors.length ? 1 : 0;
}

try {
  main();
} catch (error) {
  console.log(JSON.stringify({
    status: "ERROR",
    message: error.message
  }));

  process.exitCode = 2;
}
