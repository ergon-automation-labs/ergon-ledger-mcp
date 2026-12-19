import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { PolicyEngine } from "./policy.js";
import { CliWrapper } from "./cli.js";

const server = new Server({
  name: "ergon-ledger-mcp",
  version: "1.0.0",
}, {
  capabilities: {
    tools: {}
  }
});

const policy = new PolicyEngine();
const cli = new CliWrapper();

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "search_ledger",
        description: "Search for both 'wrong turns' (traps) and 'truths' (correct paths) related to a query",
        inputSchema: {
          type: "object",
          properties: { query: { type: "string" } },
          required: ["query"],
        },
      },
      {
        name: "log_wrong_turn",
        description: "Record a mistake or bad assumption to prevent it from happening again",
        inputSchema: {
          type: "object",
          properties: {
            type: { type: "string", enum: ["technical", "process", "pattern"] },
            description: { type: "string" },
            should_have_done: { type: "string" },
            impact: { type: "string" },
          },
          required: ["type", "description", "should_have_done"],
        },
      },
      {
        name: "record_truth",
        description: "Record a verified correct path or architectural truth",
        inputSchema: {
          type: "object",
          properties: {
            truth: { type: "string", description: "The verified correct way to do something" },
            context: { type: "string", description: "The situation or project area this truth applies to" },
          },
          required: ["truth", "context"],
        },
      },
      {
        name: "get_stats",
        description: "Get summary statistics of the ledger",
        inputSchema: { type: "object", properties: {} },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  // 1. Governance Check
  const budget = policy.checkBudget(name);
  if (!budget.allowed) {
    return {
      content: [{ type: "text", text: budget.message || `Tool ${name} is restricted.` }],
      isError: true
    };
  }

  // 2. Confirmation Check
  if (policy.needsConfirmation(name)) {
    return {
      content: [{ type: "text", text: `This action (${name}) requires explicit user approval. Please ask the user for confirmation before proceeding.` }],
      isError: false
    };
  }

  try {
    let result = "";
    switch (name) {
      case "search_ledger":
        const searchResults = await cli.search(args?.query as string);
        result = `--- Ledger Search Results for "${args?.query}" ---\n\n${searchResults}\n\n(Note: Results include both 'Wrong Turns' and 'Truths'. Contrast them to find the safest path.)`;
        break;
      case "log_wrong_turn":
        result = await cli.logWrongTurn(args as any);
        break;
      case "record_truth":
        result = await cli.recordTruth(args?.truth as string, args?.context as string);
        break;
      case "get_stats":
        result = await cli.stats();
        break;
      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    policy.incrementBudget(name);
    return { content: [{ type: "text", text: result }] };
  } catch (e: any) {
    return {
      content: [{ type: "text", text: `Execution Error: ${e.message}` }],
      isError: true
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
