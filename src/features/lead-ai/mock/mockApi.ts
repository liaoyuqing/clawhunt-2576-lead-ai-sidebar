import { gradeFromScore, weightedScore } from '../grade';
import type {
  ApplyDecision,
  ApplyResult,
  EnrichmentField,
  EnrichmentSnapshot,
  LeadAiApi,
  RecalculateRequest,
  ScoreRecalculation,
  ScenarioKey,
  TaskResult,
} from '../types';
import { enrichmentFixture, scorecardFixture } from './fixtures';

export interface MockApiOptions {
  /** 模拟网络延迟，测试里传 0 */
  delayMs?: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findField(fields: EnrichmentField[], key: string): EnrichmentField | undefined {
  return fields.find((field) => field.key === key);
}

/**
 * Mock 实现，接口签名与真实后端保持一致，替换真实实现时只需改 createLeadAiApi 的装配。
 * 真实接口对接点见 README「接口对接点」。
 */
export function createMockApi(scenario: ScenarioKey, options: MockApiOptions = {}): LeadAiApi {
  const delayMs = options.delayMs ?? 350;

  return {
    async fetchEnrichment(): Promise<EnrichmentSnapshot> {
      await sleep(delayMs);
      return enrichmentFixture(scenario);
    },

    async runEnrichment(): Promise<EnrichmentSnapshot> {
      await sleep(delayMs * 2);
      return enrichmentFixture(scenario);
    },

    async applyEnrichment(_leadId: string, decisions: ApplyDecision[]): Promise<ApplyResult> {
      await sleep(delayMs);
      const snapshot = enrichmentFixture(scenario);
      const accepted = decisions.filter((decision) => decision.accepted);
      const appliedFields: string[] = [];
      const skippedFields: ApplyResult['skippedFields'] = [];

      for (const decision of accepted) {
        const field = findField(snapshot.fields, decision.fieldKey);
        if (!field) {
          skippedFields.push({
            fieldKey: decision.fieldKey,
            fieldLabel: decision.fieldKey,
            reason: '线索档案中不存在该字段',
          });
          continue;
        }
        if (!decision.value.trim()) {
          skippedFields.push({
            fieldKey: field.key,
            fieldLabel: field.label,
            reason: '建议值为空，未写入',
          });
          continue;
        }
        if (!field.source) {
          skippedFields.push({
            fieldKey: field.key,
            fieldLabel: field.label,
            reason: '来源缺失，需人工核实后手工采纳',
          });
          continue;
        }
        appliedFields.push(field.key);
      }

      return {
        appliedFields,
        skippedFields,
        appliedAt: new Date().toISOString(),
      };
    },

    async fetchScorecard() {
      await sleep(delayMs);
      return scorecardFixture(scenario);
    },

    async recalculateScore(request: RecalculateRequest): Promise<ScoreRecalculation> {
      await sleep(delayMs);
      const card = scorecardFixture(scenario);
      const dimensions = card.dimensions.map((dimension) => {
        const change = request.changes.find((item) => item.key === dimension.key);
        return change ? { ...dimension, level: change.level } : dimension;
      });
      const score = weightedScore(dimensions);
      return {
        // 接口重算：以六维加权结果为准，便于验证「保存后显示接口重算分数」
        score,
        grade: gradeFromScore(score),
        version: card.version,
        delta: score - card.score,
        recalculatedAt: new Date().toISOString(),
        dimensions,
      };
    },

    async convertMissingInfo(_leadId: string, keys: string[]): Promise<TaskResult> {
      await sleep(Math.min(delayMs, 200));
      return {
        created: keys.length,
        taskIds: keys.map((key, index) => `TASK-2026-${String(index + 1).padStart(4, '0')}-${key.toUpperCase()}`),
      };
    },
  };
}
