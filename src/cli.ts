import { execSync } from 'child_process';
import os from 'os';
import path from 'path';

export class CliWrapper {
  private binaryPath: string = 'ergon-wrong-turn';
  private dbPath: string = path.join(os.homedir(), '.ergon', 'wrong-turns.db');

  async execute(command: string, args: string[]): Promise<string> {
    const argString = args.map(arg => `"${arg}"`).join(' ');
    try {
      const output = execSync(`${this.binaryPath} ${command} ${argString}`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe']
      });
      return output;
    } catch (e: any) {
      throw new Error(`CLI Error: ${e.stderr || e.message}`);
    }
  }

  async search(query: string): Promise<string> {
    return this.execute('search', [query]);
  }

  async list(type?: string): Promise<string> {
    return this.execute('list', type ? [`--type`, type] : []);
  }

  async logWrongTurn(params: { type: string, description: string, should_have_done: string, impact?: string }): Promise<string> {
    const args = [
      `--type`, params.type,
      `--description`, params.description,
      `--should-have-done`, params.should_have_done
    ];
    if (params.impact) {
      args.push(`--impact`, params.impact);
    }
    return this.execute('log', args);
  }

  async recordTruth(truth: string, context: string): Promise<string> {
    // Since the current CLI is 'wrong-turn' focused, we use sqlite3 directly
    // to record a "positive" truth. We'll use 'truth' as the type.
    const sql = `INSERT INTO wrong_turns (timestamp, type, description, should_have_done) 
                 VALUES (datetime('now'), 'truth', '${truth.replace(/'/g, "''")}', '${context.replace(/'/g, "''")}');`;
    
    try {
      execSync(`sqlite3 ${this.dbPath} "${sql}"`);
      return `✓ Truth recorded: ${truth}`;
    } catch (e: any) {
      throw new Error(`Database Error: ${e.message}`);
    }
  }

  async stats(): Promise<string> {
    return this.execute('stats', []);
  }
}
