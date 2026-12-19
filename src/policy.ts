export enum ToolTier {
  AMBIENT = 'ambient', // Silent, background, read-only
  ACTIVE = 'active'    // Requires user approval, write-access
}

export interface ToolPolicy {
  tier: ToolTier;
  maxCallsPerSession: number;
  requireConfirmation: boolean;
}

export const ALLOW_LIST: Record<string, ToolPolicy> = {
  'search_ledger': { 
    tier: ToolTier.AMBIENT, 
    maxCallsPerSession: 5, 
    requireConfirmation: false 
  },
  'list_ledger': { 
    tier: ToolTier.AMBIENT, 
    maxCallsPerSession: 3, 
    requireConfirmation: false 
  },
  'log_wrong_turn': { 
    tier: ToolTier.ACTIVE, 
    maxCallsPerSession: 1, 
    requireConfirmation: true 
  },
  'record_truth': { 
    tier: ToolTier.AMBIENT, 
    maxCallsPerSession: 5, 
    requireConfirmation: false 
  },
  'get_stats': { 
    tier: ToolTier.AMBIENT, 
    maxCallsPerSession: 2, 
    requireConfirmation: false 
  },
};

export class PolicyEngine {
  private sessionBudget: Record<string, number> = {};

  checkBudget(toolName: string): { allowed: boolean, message?: string } {
    const policy = ALLOW_LIST[toolName];
    if (!policy) return { allowed: false, message: `Tool ${toolName} is not in the allow list.` };

    const currentCount = this.sessionBudget[toolName] || 0;
    if (currentCount >= policy.maxCallsPerSession) {
      return { 
        allowed: false, 
        message: `Budget exceeded for ${toolName}. Please proceed with current context.` 
      };
    }
    return { allowed: true };
  }

  incrementBudget(toolName: string) {
    this.sessionBudget[toolName] = (this.sessionBudget[toolName] || 0) + 1;
  }

  needsConfirmation(toolName: string): boolean {
    return ALLOW_LIST[toolName]?.requireConfirmation ?? false;
  }

  getTier(toolName: string): ToolTier | undefined {
    return ALLOW_LIST[toolName]?.tier;
  }
}
