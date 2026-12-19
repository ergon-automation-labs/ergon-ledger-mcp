#!/bin/bash
set -euo pipefail

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Installing Ergon Cognitive Guardrails...${NC}"

# 1. Check Prerequisites
echo -e "\n${BLUE}Checking prerequisites...${NC}"
for cmd in git node npm sqlite3; do
  if ! command -v "$cmd" &> /dev/null; then
    echo -e "${YELLOW}❌ Error: $cmd is not installed. Please install it and try again.${NC}"
    exit 1
  fi
done
echo -e "${GREEN}✓ Prerequisites met.${NC}"

# 2. Setup Local Bin Directory
mkdir -p "$HOME/.local/bin"
export PATH="$HOME/.local/bin:$PATH"

# 3. Install ergon-wrong-turn-logger (The Engine)
echo -e "\n${BLUE}Installing Ergon Wrong Turn Logger...${NC}"
LOGGER_REPO="https://github.com/ergon-automation-labs/ergon-wrong-turn-logger"
LOGGER_DIR="$HOME/.ergon-logger-src"

if [ -d "$LOGGER_DIR" ]; then rm -rf "$LOGGER_DIR"; fi
git clone "$LOGGER_REPO" "$LOGGER_DIR"

cp "$LOGGER_DIR/bin/ergon-wrong-turn" "$HOME/.local/bin/ergon-wrong-turn"
chmod +x "$HOME/.local/bin/ergon-wrong-turn"
$HOME/.local/bin/ergon-wrong-turn init

echo -e "${GREEN}✓ Logger installed to ~/.local/bin/ergon-wrong-turn${NC}"

# 4. Install ergon-ledger-mcp (The Interface)
echo -e "\n${BLUE}Installing Ergon Ledger MCP Server...${NC}"
MCP_REPO="https://github.com/ergon-automation-labs/ergon-ledger-mcp"
MCP_DIR="$HOME/.ergon-ledger-mcp"

if [ -d "$MCP_DIR" ]; then rm -rf "$MCP_DIR"; fi
git clone "$MCP_REPO" "$MCP_DIR"

cd "$MCP_DIR"
npm install
npm run build
cd -

echo -e "${GREEN}✓ MCP Server built at $MCP_DIR/build/index.js${NC}"

# 5. Configure Claude Desktop
echo -e "\n${BLUE}Integrating with Claude Desktop...${NC}"
CONFIG_DIR="$HOME/Library/Application Support/Claude"
CONFIG_FILE="$CONFIG_DIR/claude_desktop_config.json"

mkdir -p "$CONFIG_DIR"

if [ ! -f "$CONFIG_FILE" ]; then
  echo '{"mcpServers": {}}' > "$CONFIG_FILE"
fi

# Use Python to safely merge the config to avoid destroying existing servers
python3 -c "
import json, os
config_path = os.path.expanduser('~/Library/Application Support/Claude/claude_desktop_config.json')
with open(config_path, 'r') as f:
    config = json.load(f)

config.setdefault('mcpServers', {})['ergon-ledger'] = {
    'command': 'node',
    'args': [os.path.expanduser('~/.ergon-ledger-mcp/build/index.js')]
}

with open(config_path, 'w') as f:
    json.dump(config, f, indent=2)
"

echo -e "${GREEN}✓ Claude Desktop configured.${NC}"

echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✨ Installation Complete!${NC}"
echo -e "1. Restart Claude Desktop."
echo -e "2. Start chatting and ask: 'Check the ledger for any wrong turns related to [topic].'"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
