#!/usr/bin/env node
/**
 * Telemetry logger & comparator for real Agent Harness Phase 01 runs.
 * Stores runs in benchmarks/runs.jsonl (0 runtime overhead for the skill).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUNS_FILE = path.join(__dirname, "runs.jsonl");

function parseArgs(argv) {
  const args = { summary: false };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--summary") args.summary = true;
    else if (k.startsWith("--")) args[k.slice(2)] = argv[++i];
  }
  return args;
}

function readRuns() {
  if (!fs.existsSync(RUNS_FILE)) return [];
  return fs
    .readFileSync(RUNS_FILE, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
}

const args = parseArgs(process.argv);

if (args.summary) {
  const runs = readRuns();
  if (!runs.length) {
    console.log("No benchmark runs logged yet in benchmarks/runs.jsonl.");
    process.exit(0);
  }
  console.table(
    runs.map((r) => ({
      timestamp: r.timestamp.slice(0, 19),
      scenario: r.scenario,
      label: r.label,
      model: r.model,
      input: r.input_tokens,
      cached: r.cached_input_tokens,
      output: r.output_tokens,
      total: r.total_tokens,
      tools: r.tool_calls,
      retries: r.validation_retries,
    })),
  );
  process.exit(0);
}

if (!args.scenario || args.input === undefined || args.output === undefined) {
  console.error(
    'Usage:\n  node benchmarks/log-run.mjs --scenario A --label v2 --model "Gemini" --input 5600 --cached 1800 --output 620 --tools 5 --retries 0\n  node benchmarks/log-run.mjs --summary',
  );
  process.exit(1);
}

const inputTokens = Number(args.input || 0);
const cachedTokens = Number(args.cached || 0);
const outputTokens = Number(args.output || 0);

const entry = {
  timestamp: new Date().toISOString(),
  scenario: String(args.scenario).toUpperCase(),
  label: args.label || "default",
  model: args.model || "unknown",
  input_tokens: inputTokens,
  cached_input_tokens: cachedTokens,
  uncached_input_tokens: Math.max(0, inputTokens - cachedTokens),
  output_tokens: outputTokens,
  total_tokens: inputTokens + outputTokens,
  tool_calls: Number(args.tools || 0),
  validation_retries: Number(args.retries || 0),
  notes: args.notes || "",
};

fs.appendFileSync(RUNS_FILE, JSON.stringify(entry) + "\n", "utf8");
console.log(JSON.stringify({ ok: true, logged: entry }));
