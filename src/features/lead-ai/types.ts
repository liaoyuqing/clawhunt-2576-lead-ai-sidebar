export type ScenarioKey = 'processing' | 'success' | 'failure' | 'partial_missing_sources';

/**
 * 线索实体：主键与业务编号分离。
 * id 为 UUID 主键，路由 /workbench/leads/:id 与 LeadAiApi 的 leadId 入参都用它；
 * code 为业务编号，仅用于界面展示与沟通，不作主键。
 */
export interface LeadProfile {
  /** UUID 主键 */
  id: string;
  /** 业务编号（展示用），例如 LEAD-2026-0187 */
  code: string;
  name: string;
  shortName: string;
  industry: string;
  city: string;
  channel: string;
  owner: string;
  phone: string;
  lastFollowUp: string;
  note: string;
}

export type EnrichmentStatus = 'idle' | 'running' | 'succeeded' | 'failed';

export type SourceKind = 'snippet' | 'official_site';

export interface SourceRef {
  /** 来源名称，例如工商登记公示、企业官网 */
  label: string;
  kind: SourceKind;
  /** 官网页面地址；仅在 kind=official_site 时提供 */
  url?: string;
  /** 来源原文片段 */
  snippet?: string;
  fetchedAt: string;
}

export interface EnrichmentField {
  key: string;
  label: string;
  currentValue: string;
  suggestedValue: string;
  /** 0-1，低于 0.6 视为低置信 */
  confidence: number;
  source: SourceRef | null;
}

export type StepStatus = 'done' | 'active' | 'pending';

export interface EnrichmentStep {
  key: string;
  label: string;
  status: StepStatus;
}

export interface EnrichmentError {
  code: string;
  message: string;
  retryable: boolean;
}

export interface EnrichmentSnapshot {
  taskId: string;
  status: EnrichmentStatus;
  /** 0-100 */
  progress: number;
  steps: EnrichmentStep[];
  fields: EnrichmentField[];
  error?: EnrichmentError;
  updatedAt: string;
}

export interface ApplyDecision {
  fieldKey: string;
  accepted: boolean;
  value: string;
}

export interface SkippedField {
  fieldKey: string;
  fieldLabel: string;
  reason: string;
}

export interface ApplyResult {
  appliedFields: string[];
  skippedFields: SkippedField[];
  appliedAt: string;
}

export type Grade = 'A' | 'B' | 'C' | 'D';

export interface ScoreDimension {
  key: string;
  name: string;
  /** 权重 0-1，六维合计为 1 */
  weight: number;
  /** 1-5 级 */
  level: number;
  evidence: string;
  evidenceSources: string[];
}

export interface MissingInfoItem {
  key: string;
  label: string;
  hint: string;
}

export type RiskLevel = 'high' | 'medium' | 'low';

export interface RiskFlag {
  key: string;
  label: string;
  level: RiskLevel;
}

export interface Scorecard {
  leadId: string;
  score: number;
  grade: Grade;
  /** 评分卡版本，例如 scorecard-v2.3 */
  version: string;
  evaluatedAt: string;
  dimensions: ScoreDimension[];
  missingInfo: MissingInfoItem[];
  riskFlags: RiskFlag[];
}

export interface ScoreChange {
  key: string;
  level: number;
  /** 该维度的独立调整原因，必填 */
  reason: string;
}

export interface RecalculateRequest {
  leadId: string;
  changes: ScoreChange[];
}

export interface ScoreRecalculation {
  score: number;
  grade: Grade;
  version: string;
  /** 相对调整前的分数变化 */
  delta: number;
  recalculatedAt: string;
  dimensions: ScoreDimension[];
}

export interface TaskResult {
  created: number;
  taskIds: string[];
}

export interface LeadAiApi {
  fetchEnrichment(leadId: string): Promise<EnrichmentSnapshot>;
  runEnrichment(leadId: string): Promise<EnrichmentSnapshot>;
  applyEnrichment(leadId: string, decisions: ApplyDecision[]): Promise<ApplyResult>;
  fetchScorecard(leadId: string): Promise<Scorecard>;
  recalculateScore(request: RecalculateRequest): Promise<ScoreRecalculation>;
  convertMissingInfo(leadId: string, keys: string[]): Promise<TaskResult>;
}
