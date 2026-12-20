#!/usr/bin/env node
// Cognitive Guardrails — live governance demo.
//
// Drives the REAL ergon-ledger-mcp server over stdio (no mocks) and shows the
// PolicyEngine enforcing itself: session budgets, tool tiers, confirmation gates.
// Every line printed here is an actual JSON-RPC round-trip to the server.
//
//   node scripts/demo-governance.mjs
//
// This doubles as a smoke test: if governance is not enforced, the exit code is 1.

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (r) => (r.content && r.content[0] && r.content[0].text) || "";

// Terminal styling (degrades to plain text when not a TTY / in GIF capture).
const C = process.stdout.isTTY
  ? {
      cyan: (s) => `\x1b[36m${s}\x1b[0m`,
      green: (s) => `\x1b[32m${s}\x1b[0m`,
      red: (s) => `\x1b[31m${s}\x1b[0m`,
      yellow: (s) => `\x1b[33m${s}\x1b[0m`,
      dim: (s) => `\x1b[2m${s}\x1b[0m`,
      bold: (s) => `\x1b[1m${s}\x1b[0m`,
    }
  : Object.fromEntries(["cyan", "green", "red", "yellow", "dim", "bold"].map((k) => [k, (s) => s]));

let failures = 0;
const check = (cond, label) => {
  if (!cond) failures++;
  return cond;
};

async function main() {
  console.log(C.dim("┌─ ergon-ledger-mcp · Cognitive Guardrails " + "─".repeat(30)));
  await sleep(400);
  console.log(C.dim("│ connecting to server over stdio (real JSON-RPC, no mocks)"));
  await sleep(500);

  const client = new Client({ name: "governance-demo", version: "1.0.0" }, { capabilities: {} });
  await client.connect(new StdioClientTransport({ command: "node", args: ["build/index.js"] }));

  const info = client.getServerVersion();
  console.log(C.dim("│ server: ") + C.bold(info.name) + " v" + info.version + C.dim(" · transport: stdio"));
  await sleep(400);

  // ── 1. The governed surface ──────────────────────────────────────────────
  const tools = await client.listTools();
  const names = tools.tools.map((t) => t.name);
  console.log("│");
  console.log("└─ " + C.bold("tools/list") + C.dim(` → ${names.length} governed tools`));
  await sleep(600);
  for (const t of tools.tools) {
    console.log("   " + C.cyan("•") + " " + C.bold(t.name) + C.dim(` — ${t.description.slice(0, 58)}…`));
    await sleep(250);
  }
  check(names.length === 4, "expected 4 tools");
  await sleep(500);

  // ── 2. Memory works: search the ledger ──────────────────────────────────
  console.log("");
  console.log(C.bold("→ search_ledger") + C.dim('("sed")  [AMBIENT tier · read-only]'));
  await sleep(700);
  const search = await client.callTool({ name: "search_ledger", arguments: { query: "sed" } });
  const sText = text(search);
  const found = /sed|mix\.exs|bump-version/i.test(sText);
  console.log("   " + (found ? C.green("✓ ledger recall") : C.red("✗ no recall")) + C.dim(" — traps & truths returned for contrast"));
  check(found, "search_ledger should surface a trap");
  await sleep(600);

  // ── 3. The governance moment: session budget ────────────────────────────
  // get_stats has maxCallsPerSession: 2. Calls 1 & 2 pass; call 3 is blocked.
  console.log("");
  console.log(C.bold("→ get_stats") + C.dim("  [AMBIENT tier · budget 2/session]"));
  for (let i = 1; i <= 3; i++) {
    await sleep(550);
    const r = await client.callTool({ name: "get_stats", arguments: {} });
    const blocked = !!r.isError;
    if (i < 3) {
      console.log(`   call ${i}: ` + C.green("✓ allowed") + C.dim(" (stats returned)"));
      check(!blocked, `get_stats call ${i} should be allowed`);
    } else {
      const ok = check(blocked, "get_stats call 3 must be blocked");
      console.log(`   call ${i}: ` + (ok ? C.red("✗ BLOCKED") : C.red("? not blocked")) + " — " + C.dim(text(r).trim()));
    }
  }
  await sleep(500);

  // ── 4. The ACTIVE tier: confirmation gate ───────────────────────────────
  console.log("");
  console.log(C.bold("→ log_wrong_turn") + C.dim("  [ACTIVE tier · requires confirmation]"));
  await sleep(650);
  const gated = await client.callTool({
    name: "log_wrong_turn",
    arguments: { type: "technical", description: "demo probe", should_have_done: "demo probe" },
  });
  const gatedText = text(gated);
  const needsApproval = /approval|confirm/i.test(gatedText);
  const ok = check(needsApproval, "log_wrong_turn must require approval");
  console.log("   " + (ok ? C.yellow("⦿ GATED") : C.red("? not gated")) + " — " + C.dim(gatedText.trim().slice(0, 72) + "…"));
  await sleep(500);

  // ── 5. Verdict ──────────────────────────────────────────────────────────
  console.log("");
  console.log(C.dim("┌─ governance enforced " + "─".repeat(34)));
  console.log("│ " + C.green("✓") + " session budget blocks the 3rd call   " + C.dim("(agent loops cannot run away)"));
  console.log("│ " + C.yellow("⦿") + " ACTIVE tier demands approval         " + C.dim("(writes are never silent)"));
  console.log("│ " + C.cyan("✓") + " AMBIENT recall is free & read-only    " + C.dim("(memory costs nothing to query)"));
  console.log("└─ " + C.bold("The guardrail is the product.") + (failures ? C.red(`  [${failures} check(s) failed]`) : ""));

  await client.close();
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(C.red("demo failed: ") + e.message);
  process.exit(1);
});
