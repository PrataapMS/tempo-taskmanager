import type { Complexity } from '@/domain';

/** Spec §6: the AI estimates and breaks tasks down; it never schedules. */
export interface AiProvider {
  readonly id: 'gemini' | 'openai-compatible' | 'rule-based';
  breakdown(req: BreakdownRequest, signal: AbortSignal): Promise<BreakdownResult>;
}

export interface BreakdownRequest {
  title: string;
  notes?: string;
  projectName?: string;
  today: string;
}

export interface BreakdownResult {
  complexity: Complexity;
  estimateMin: number;
  subtasks: { title: string; estimateMin: number }[]; // max 8, in doing order
  clarifyingQuestion?: string; // when the task is too vague
}
