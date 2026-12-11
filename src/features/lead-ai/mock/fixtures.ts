import type {
  EnrichmentField,
  EnrichmentSnapshot,
  LeadProfile,
  Scorecard,
  ScoreDimension,
  ScenarioKey,
} from '../types';

/**
 * 全部为虚构演示数据：企业、联系人、电话、地址均为示例，不对应任何真实主体。
 * 用于在没有客户环境与账号的情况下跑通交互与回归测试。
 */
export const DEMO_LEAD = {
  /** UUID 主键：路由与接口入参使用，界面不直接展示 */
  id: '7c9f2a54-1b3e-4d68-9a07-5e2f8b1c3d44',
  /** 业务编号：界面展示用，与《统一技术约定》的主键/编号分离一致 */
  code: 'LEAD-2026-0187',
  name: '星澜智造科技（苏州）有限公司',
  shortName: '星澜智造',
  industry: '智能装备制造',
  city: '苏州',
  channel: '官网表单',
  owner: '招商一组 · 周敏',
  phone: '0512-6688 1200',
  lastFollowUp: '2026-12-09 10:20',
  note: '演示数据：仅用于 AI 初判侧栏的交互与截图。',
} as const satisfies LeadProfile;

/** 演示库中的线索集合；按 UUID 主键查询 */
export const DEMO_LEADS: LeadProfile[] = [DEMO_LEAD];

/** 按 UUID 主键查线索；找不到时返回 undefined */
export function findLeadProfile(leadId: string): LeadProfile | undefined {
  return DEMO_LEADS.find((lead) => lead.id === leadId);
}

const SOURCE_GONGSHANG = {
  label: '国家企业信用信息公示系统（演示数据）',
  kind: 'snippet' as const,
  snippet:
    '统一社会信用代码 91320594MA2W8K3X7Q；注册资本 1200 万元人民币；成立日期 2016-03-18；登记状态 存续（在营、开业、在册）。',
  fetchedAt: '2026-12-11T09:12:00+08:00',
};

const SOURCE_ANNUAL_REPORT = {
  label: '企业年度报告公示（演示数据）',
  kind: 'snippet' as const,
  snippet:
    '2025 年度报告：参保人数 86 人；资产总额 2.4 亿元；营业收入 3.1 亿元；从业人数 92 人。',
  fetchedAt: '2026-12-11T09:14:00+08:00',
};

const SOURCE_OFFICIAL_SITE = {
  label: '企业官网 · 关于我们（演示数据）',
  kind: 'official_site' as const,
  url: 'https://www.xinglan-zhizao.example/about',
  snippet:
    '公司聚焦工业自动化产线与智能仓储，服务汽车零部件、新能源两个行业，在苏州、无锡设有交付团队。',
  fetchedAt: '2026-12-11T09:15:00+08:00',
};

const SOURCE_JOB = {
  label: '招聘页面公开信息（演示数据）',
  kind: 'official_site' as const,
  url: 'https://www.xinglan-zhizao.example/careers',
  snippet: '在招岗位：采购经理 1 人、供应链专员 2 人、自动化工程师 6 人。',
  fetchedAt: '2026-12-11T09:17:00+08:00',
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const BASE_FIELDS: EnrichmentField[] = [
  {
    key: 'credit_code',
    label: '统一社会信用代码',
    currentValue: '未填写',
    suggestedValue: '91320594MA2W8K3X7Q',
    confidence: 0.96,
    source: SOURCE_GONGSHANG,
  },
  {
    key: 'registered_capital',
    label: '注册资本',
    currentValue: '500 万元',
    suggestedValue: '1,200 万元',
    confidence: 0.91,
    source: SOURCE_GONGSHANG,
  },
  {
    key: 'employee_count',
    label: '参保人数',
    currentValue: '未填写',
    suggestedValue: '86 人',
    confidence: 0.55,
    source: SOURCE_ANNUAL_REPORT,
  },
  {
    key: 'industry_tag',
    label: '行业标签',
    currentValue: '智能制造',
    suggestedValue: '智能装备制造 / 工业自动化',
    confidence: 0.88,
    source: SOURCE_OFFICIAL_SITE,
  },
  {
    key: 'official_site',
    label: '企业官网',
    currentValue: '未填写',
    suggestedValue: 'https://www.xinglan-zhizao.example',
    confidence: 0.93,
    source: SOURCE_OFFICIAL_SITE,
  },
  {
    key: 'switchboard_phone',
    label: '联系电话',
    currentValue: '未填写',
    suggestedValue: '0512-6688 1200',
    confidence: 0.42,
    source: SOURCE_OFFICIAL_SITE,
  },
  {
    key: 'office_address',
    label: '办公地址',
    currentValue: '苏州工业园区',
    suggestedValue: '苏州工业园区星湖街 88 号 B 座 7 层',
    confidence: 0.79,
    source: SOURCE_OFFICIAL_SITE,
  },
  {
    key: 'decision_maker',
    label: '采购决策人',
    currentValue: '未填写',
    suggestedValue: '陈立（采购总监，示例联系人）',
    confidence: 0.58,
    source: SOURCE_JOB,
  },
];

const BASE_DIMENSIONS: ScoreDimension[] = [
  {
    key: 'scale',
    name: '企业规模与经营实力',
    weight: 0.2,
    level: 4,
    evidence: '注册资本 1,200 万元、参保 86 人，属区域中型制造企业。',
    evidenceSources: ['工商公示', '年度报告'],
  },
  {
    key: 'fit',
    name: '需求匹配度',
    weight: 0.25,
    level: 5,
    evidence: '知识库命中「产业资源对接」相关咨询 3 次，与本平台会员服务高度重合。',
    evidenceSources: ['线索跟进记录'],
  },
  {
    key: 'budget',
    name: '预算与付费能力',
    weight: 0.2,
    level: 3,
    evidence: '公开财报缺失，按同业客单价推算年度预算 30–50 万元，需人工确认。',
    evidenceSources: ['行业对标模型'],
  },
  {
    key: 'chain',
    name: '决策链清晰度',
    weight: 0.15,
    level: 2,
    evidence: '仅识别到采购总监，最终决策人与审批流程未确认。',
    evidenceSources: ['官网组织架构'],
  },
  {
    key: 'reach',
    name: '触达与关系',
    weight: 0.1,
    level: 3,
    evidence: '近 90 天有 2 次官网表单留言，暂无回访记录。',
    evidenceSources: ['官网表单'],
  },
  {
    key: 'timing',
    name: '时效与商机信号',
    weight: 0.1,
    level: 4,
    evidence: '上月新增 2 条扩产备案，处于产能扩张窗口期。',
    evidenceSources: ['园区公开信息'],
  },
];

const BASE_SCORECARD: Scorecard = {
  leadId: DEMO_LEAD.id,
  score: 73,
  grade: 'B',
  version: 'scorecard-v2.3',
  evaluatedAt: '2026-12-11T09:20:00+08:00',
  dimensions: BASE_DIMENSIONS,
  missingInfo: [
    { key: 'budget_range', label: '采购预算区间', hint: '影响预算维度等级判定' },
    { key: 'contract_expiry', label: '现有供应商合同到期时间', hint: '判断切入时机' },
    { key: 'decision_chain', label: '决策链最终审批人', hint: '影响决策链清晰度' },
  ],
  riskFlags: [
    { key: 'no_bid', label: '近 12 个月无公开中标记录', level: 'medium' },
    { key: 'hiring', label: '招聘页显示研发岗扩招，可能分散预算', level: 'low' },
    { key: 'single_contact', label: '仅单一联系人，决策链未验证', level: 'high' },
  ],
};

const PROCESSING_STEPS = [
  { key: 'registry', label: '抓取工商登记信息', status: 'done' as const },
  { key: 'official_site', label: '提取官网公开信息', status: 'done' as const },
  { key: 'industry', label: '匹配行业标签', status: 'active' as const },
  { key: 'contact', label: '核验联系方式', status: 'pending' as const },
  { key: 'summary', label: '汇总各字段置信度', status: 'pending' as const },
];

export function enrichmentFixture(scenario: ScenarioKey): EnrichmentSnapshot {
  const base = {
    taskId: 'ENR-20261211-0042',
    updatedAt: '2026-12-11T09:18:00+08:00',
  };

  if (scenario === 'processing') {
    return {
      ...base,
      status: 'running',
      progress: 62,
      steps: clone(PROCESSING_STEPS),
      fields: [],
    };
  }

  if (scenario === 'failure') {
    return {
      ...base,
      status: 'failed',
      progress: 38,
      steps: clone(PROCESSING_STEPS).map((step) =>
        step.key === 'industry' ? { ...step, status: 'active' } : step,
      ),
      fields: [],
      error: {
        code: 'UPSTREAM_TIMEOUT',
        message: '公开数据源响应超时（上游返回 504），已完成的 2 个字段未写入线索档案。',
        retryable: true,
      },
    };
  }

  if (scenario === 'partial_missing_sources') {
    const fields = clone(BASE_FIELDS).map((field) => {
      if (field.key === 'employee_count' || field.key === 'decision_maker') {
        return { ...field, source: null };
      }
      return field;
    });
    return {
      ...base,
      status: 'succeeded',
      progress: 100,
      steps: clone(PROCESSING_STEPS).map((step) => ({ ...step, status: 'done' as const })),
      fields,
    };
  }

  return {
    ...base,
    status: 'succeeded',
    progress: 100,
    steps: clone(PROCESSING_STEPS).map((step) => ({ ...step, status: 'done' as const })),
    fields: clone(BASE_FIELDS),
  };
}

export function scorecardFixture(scenario: ScenarioKey): Scorecard {
  if (scenario === 'failure') {
    // 补全任务失败不影响已生成的评分卡；此处仍返回上一次评估结果，便于对比失败态下的完整侧栏。
    return clone(BASE_SCORECARD);
  }
  return clone(BASE_SCORECARD);
}

export function baseScore(): number {
  return BASE_SCORECARD.score;
}
