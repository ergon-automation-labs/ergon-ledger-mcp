# 🛡️ Ergon Ledger MCP

**Stop your AI from repeating the same mistakes.**

<div align="center">
  <img src="assets/hero-banner.gif" alt="Ergon Ledger Hero Banner" width="100%">
</div>

The **Ergon Ledger MCP** is a cognitive guardrail system that gives your AI agents a persistent, project-specific memory of "Wrong Turns" (traps) and "Truths" (verified paths).

Instead of fighting the same hallucinations across every new session, the Ledger allows you to leave "breadcrumbs" that your AI can query in real-time, ensuring it learns from every mistake and follows the correct architectural path.

---

## 📖 The Journey from Friction to Flow

| 1. The Trap | 2. The Mark | 3. The Map | 4. The Pivot |
| :---: | :---: | :---: | :---: |
| ![Panel 1](assets/panel1.png) | ![Panel 2](assets/panel2.png) | ![Panel 3](assets/panel3.png) | ![Panel 4](assets/panel4.png) |
| *Session 1: Confident failure.* | *The human logs the lesson.* | *A map of project wisdom.* | *Session 10: Instant reliability.* |

---

## 🌀 The Problem: AI Groundhog Day
You've spent an hour teaching Claude that `User.create` requires a `tenant_id`, not a `user_id`. You fix the bug, the task is done. 

Two days later, in a new session, the AI suggests the exact same wrong approach. You're back to square one. This is **AI Friction**—the loss of institutional knowledge across session boundaries.

## 💎 The Solution: Truths & Traps
The Ergon Ledger transforms your codebase into a map for AI explorers.

- **🚩 The Traps (Wrong Turns):** "I tried to use `sed` to bump the version and it broke the release; don't do this."
- **✅ The Truths (Verified Paths):** "The correct way to bump the version is using `make bump-version BUMP=patch`."

By recording both, you provide the AI with **contrast**. It doesn't just know what to do; it knows what *not* to do and *why*.

---

## 🚀 Quick Start

The fastest way to get started is via our universal installer:

```bash
curl -sSL https://raw.githubusercontent.com/ergon-automation-labs/ergon-ledger-mcp/main/install-ergon-guardrails.sh | bash
```

### What this does:
1.  **Installs the Engine**: Sets up `ergon-wrong-turn` CLI in `~/.local/bin`.
2.  **Builds the Interface**: Compiles the MCP server locally.
3.  **Wires the IDE**: Automatically adds the server to your `claude_desktop_config.json`.

**Restart Claude Desktop**, and you're ready.

---

## 🛠️ How it Works

<div align="center">
  <img src="assets/mcp-demo.gif" alt="MCP Interface Showcase" width="80%">
</div>

### 1. Recording a Lesson
When you catch an AI making a mistake, log it:
```bash
ergon-wrong-turn log --type technical --description "Tried to use X" --should-have-done "Use Y instead"
```
Or, record a verified truth:
```bash
# Via the MCP server or CLI extension
record_truth "Always use the tenant_id for user lookups" "Auth Module"
```

### 2. Automatic Injection
The MCP server provides a governed interface to your AI. Whenever Claude is unsure, it can call `search_ledger`. 

**The Result:**
> **Claude:** "I'm about to update the versioning. I'll check the ledger first... Ah, I see a note here: *'Don't use sed on mix.exs, use make bump-version.'* I will use the Makefile target instead."

---

## 🛡️ Enterprise-Grade Governance
We believe AI tools should be helpful, not intrusive. The Ergon Ledger includes a built-in **Policy Engine**:

- **Ambient Access**: Read-only searches happen silently in the background.
- **Active Guardrails**: Writing new lessons requires explicit user approval, preventing the AI from "polluting" your memory with its own hallucinations.
- **Session Budgets**: Prevents "agent loops" by limiting the number of searches per task.

## 📦 Technical Stack
- **Engine**: Bash & SQLite (Zero-dependency, portable, Git-friendly).
- **Interface**: TypeScript & MCP SDK (Standardized for Claude Desktop, Cursor, and Windsurf).
- **Storage**: Local SQLite database (Absolute privacy and ownership of your knowledge).

---

## 📜 License
MIT — Marked freely, for all who explore.
