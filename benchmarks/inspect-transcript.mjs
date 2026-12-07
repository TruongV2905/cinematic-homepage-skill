#!/usr/bin/env node
/**
 * Reads exact token telemetry from Antigravity's local transcript.jsonl logs.
 * In Antigravity transcripts:
 *   - input_tokens = newly added (uncached) input tokens for that step
 *   - cache_read_tokens = cached prefix tokens reused in that step
 *   - output_tokens = generated output tokens for that step
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUNS_FILE = path.join(__dirname, "runs.jsonl");
const BRAIN_DIR = path.join(os.homedir(), ".gemini", "antigravity", "brain");

function parseArgs(argv) {
  const args = { latest: false, list: false, log: false };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--latest") args.latest = true;
    else if (k === "--list") args.list = true;
    else if (k === "--log") args.log = true;
    else if (k.startsWith("--")) args[k.slice(2)] = argv[++i];
  }
  return args;
}

function findTranscripts() {
  if (!fs.existsSync(BRAIN_DIR)) return [];
  const items = [];
  for (const dir of fs.readdirSync(BRAIN_DIR, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const tPath = path.join(BRAIN_DIR, dir.name, ".system_generated", "logs", "transcript.jsonl");
    if (fs.existsSync(tPath)) {
      const stat = fs.statSync(tPath);
      items.push({ id: dir.name, path: tPath, mtimeMs: stat.mtimeMs, updated: stat.mtime.toISOString() });
    }
  }
  return items.sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function analyzeTranscript(tPath) {
  const lines = fs
    .readFileSync(tPath, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

  let newInputTotal = 0;
  let cacheTotal = 0;
  let outputTotal = 0;
  let peakContext = 0;
  let toolCallsTotal = 0;
  let userTurns = 0;
  let firstPrompt = "";
  let model = "unknown";
  const steps = [];

  for (const l of lines) {
    if (l.type === "USER_INPUT") {
      userTurns++;
      if (!firstPrompt && typeof l.content === "string") {
        const clean = l.content
          .replace(/<\/?USER_REQUEST>/g, "")
          .replace(/<ADDITIONAL_METADATA>[\s\S]*$/m, "")
          .trim()
          .replace(/\s+/g, " ");
        firstPrompt = clean.slice(0, 70);
      }
    }
    if (l.input_tokens !== undefined || l.output_tokens !== undefined) {
      const newInp = Number(l.input_tokens || 0);
      const cache = Number(l.cache_read_tokens || 0);
      const out = Number(l.output_tokens || 0);
      const ctx = newInp + cache;
      const calls = Array.isArray(l.tool_calls) ? l.tool_calls : [];
      if (l.model) model = l.model;

      newInputTotal += newInp;
      cacheTotal += cache;
      outputTotal += out;
      if (ctx > peakContext) peakContext = ctx;
      toolCallsTotal += calls.length;

      const toolSummary = calls
        .map((c) => {
          const p = c.args?.Path ? String(c.args.Path).replace(/^"|"$/g, "") : "";
          const base = p ? path.basename(p) : "";
          return base ? `${c.name}(${base})` : c.name;
        })
        .join(", ");

      steps.push({
        step: l.step_index,
        new_input: newInp,
        cache_read: cache,
        ctx_size: ctx,
        output: out,
        tools: toolSummary || "-",
      });
    }
  }

  return {
    firstPrompt,
    model,
    userTurns,
    steps,
    totals: {
      new_input_tokens: newInputTotal,
      cache_read_tokens: cacheTotal,
      peak_context_tokens: peakContext,
      output_tokens: outputTotal,
      new_plus_output_tokens: newInputTotal + outputTotal,
      tool_calls: toolCallsTotal,
      llm_calls: steps.length,
    },
  };
}

const args = parseArgs(process.argv);
const all = findTranscripts();

if (args.list || (!args.id && !args.latest)) {
  const recent = all.slice(0, 8).map((item) => {
    try {
      const res = analyzeTranscript(item.path);
      return {
        conversation_id: item.id,
        updated: item.updated.slice(0, 19),
        turns: res.userTurns,
        peak_ctx: res.totals.peak_context_tokens,
        new_in: res.totals.new_input_tokens,
        output: res.totals.output_tokens,
        tools: res.totals.tool_calls,
        prompt: res.firstPrompt,
      };
    } catch {
      return { conversation_id: item.id, updated: item.updated.slice(0, 19), turns: "?", peak_ctx: "?", new_in: "?", output: "?", tools: "?", prompt: "(unreadable)" };
    }
  });
  console.table(recent);
  console.log("Run with --id <conversation_id> or --latest to inspect step-by-step tokens.");
  process.exit(0);
}

const target = args.id ? all.find((x) => x.id === args.id) : all[0];
if (!target) {
  console.error(`Transcript not found for id=${args.id || "latest"} in ${BRAIN_DIR}`);
  process.exit(1);
}

const report = analyzeTranscript(target.path);
console.log(`Conversation: ${target.id}`);
console.log(`Prompt:       ${report.firstPrompt}`);
console.log(`Model:        ${report.model}`);
console.table(report.steps);
console.log("=== TOTAL TOKEN USAGE ===");
console.table([report.totals]);

if (args.log) {
  const entry = {
    timestamp: new Date().toISOString(),
    conversation_id: target.id,
    scenario: String(args.scenario || "A").toUpperCase(),
    label: args.label || "antigravity-run",
    model: report.model,
    input_tokens: report.totals.new_input_tokens + report.totals.cache_read_tokens,
    cached_input_tokens: report.totals.cache_read_tokens,
    uncached_input_tokens: report.totals.new_input_tokens,
    peak_context_tokens: report.totals.peak_context_tokens,
    output_tokens: report.totals.output_tokens,
    total_tokens: report.totals.new_input_tokens + report.totals.cache_read_tokens + report.totals.output_tokens,
    tool_calls: report.totals.tool_calls,
    validation_retries: Number(args.retries || 0),
    notes: args.notes || report.firstPrompt,
  };
  fs.appendFileSync(RUNS_FILE, JSON.stringify(entry) + "\n", "utf8");
  console.log(`Logged to ${path.relative(process.cwd(), RUNS_FILE)}`);
}
