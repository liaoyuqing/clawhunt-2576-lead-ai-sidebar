import { Radio } from 'tdesign-react';
import { LeadAiSidebar } from '../features/lead-ai/LeadAiSidebar';
import { DEMO_LEAD, findLeadProfile } from '../features/lead-ai/mock/fixtures';
import type { ScenarioKey } from '../features/lead-ai/types';
import './lead-detail.css';

const SCENARIO_OPTIONS: { label: string; value: ScenarioKey }[] = [
  { label: '处理中', value: 'processing' },
  { label: '成功', value: 'success' },
  { label: '失败', value: 'failure' },
  { label: '部分来源缺失', value: 'partial_missing_sources' },
];

interface LeadDetailPageProps {
  leadId: string;
  scenario: ScenarioKey;
  onScenarioChange: (scenario: ScenarioKey) => void;
}

export function LeadDetailPage({ leadId, scenario, onScenarioChange }: LeadDetailPageProps) {
  // 路由拿到的是 UUID 主键，界面展示业务编号；编号由 mock 侧按主键查得，不在组件里硬编码
  const lead = findLeadProfile(leadId) ?? DEMO_LEAD;
  return (
    <div className="lead-page">
      <header className="lead-page__top">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            MS
          </span>
          <div>
            <strong>会员空间平台</strong>
            <span className="brand__sub">招商工作台</span>
          </div>
        </div>
        <nav className="lead-page__crumb" aria-label="面包屑">
          线索管理 <span aria-hidden="true">/</span> <span>线索详情</span> <span aria-hidden="true">/</span>
          <strong>{lead.code}</strong>
        </nav>
        <div className="lead-page__user">招商一组 · 周敏</div>
      </header>

      <div className="scenario-bar" data-testid="scenario-bar">
        <span className="scenario-bar__label">演示场景（mock 接口）</span>
        <Radio.Group
          value={scenario}
          options={SCENARIO_OPTIONS}
          onChange={(value) => onScenarioChange(value as ScenarioKey)}
          variant="default-filled"
        />
        <span className="scenario-bar__hint">
          切换后写入地址栏，可直接分享到某个状态；真实环境由接口返回状态驱动。
        </span>
      </div>

      <main className="lead-page__main">
        <section className="lead-main">
          <div className="lead-main__card">
            <div className="lead-main__head">
              <div>
                <h1>{DEMO_LEAD.name}</h1>
                <p className="ai-muted">
                  {DEMO_LEAD.industry} · {DEMO_LEAD.city} · 来源 {DEMO_LEAD.channel}
                  <span className="demo-tag">演示数据</span>
                </p>
              </div>
              <span className="lead-stage">跟进中</span>
            </div>
            <dl className="lead-fields">
              <div>
                <dt>线索编号</dt>
                <dd>{lead.code}</dd>
              </div>
              <div>
                <dt>所属行业</dt>
                <dd>{DEMO_LEAD.industry}</dd>
              </div>
              <div>
                <dt>联系电话</dt>
                <dd>{DEMO_LEAD.phone}</dd>
              </div>
              <div>
                <dt>负责人</dt>
                <dd>{DEMO_LEAD.owner}</dd>
              </div>
              <div>
                <dt>最近跟进</dt>
                <dd>{DEMO_LEAD.lastFollowUp}</dd>
              </div>
              <div>
                <dt>线索来源</dt>
                <dd>{DEMO_LEAD.channel}</dd>
              </div>
            </dl>
            <p className="ai-muted lead-main__note">{DEMO_LEAD.note}</p>
          </div>

          <div className="lead-main__card">
            <h2 className="lead-main__section-title">跟进记录</h2>
            <ul className="timeline">
              <li>
                <span className="timeline__time">2026-12-09 10:20</span>
                <div>
                  <strong>官网表单留言</strong>
                  <p>咨询「产业资源对接」会员服务，希望了解年度合作方案与成功案例。</p>
                </div>
              </li>
              <li>
                <span className="timeline__time">2026-12-05 16:40</span>
                <div>
                  <strong>首次电话触达</strong>
                  <p>接通行政前台，转采购部未接通；记录待补充决策链信息。</p>
                </div>
              </li>
              <li>
                <span className="timeline__time">2026-11-28 09:10</span>
                <div>
                  <strong>线索创建</strong>
                  <p>由园区产业活动名单导入，负责人周敏。</p>
                </div>
              </li>
            </ul>
          </div>
          <div className="lead-main__card">
            <h2 className="lead-main__section-title">AI 推荐的会员服务匹配</h2>
            <ul className="match-list">
              <li>
                <span className="match-list__name">产业资源对接（季度专场）</span>
                <span className="match-list__score">匹配度 92%</span>
                <p className="ai-muted">依据：官网提到服务汽车零部件与新能源两个行业，与本平台会员构成重合度高。</p>
              </li>
              <li>
                <span className="match-list__name">供应链协同工作坊</span>
                <span className="match-list__score">匹配度 81%</span>
                <p className="ai-muted">依据：招聘页显示采购与供应链岗位扩招，存在供应商寻源需求。</p>
              </li>
              <li>
                <span className="match-list__name">会员专属场地档期</span>
                <span className="match-list__score">匹配度 64%</span>
                <p className="ai-muted">依据：二期厂房扩建，预计 2027 年一季度投产后有发布会场地需求。</p>
              </li>
            </ul>
            <p className="ai-muted">以上为演示数据，正式环境由推荐服务返回。</p>
          </div>

          <div className="lead-main__card">
            <h2 className="lead-main__section-title">商机流转</h2>
            <ul className="timeline">
              <li>
                <span className="timeline__time">2026-12-10 14:05</span>
                <div>
                  <strong>分配至招商一组</strong>
                  <p>按行业标签「智能装备制造」自动分配给周敏。</p>
                </div>
              </li>
              <li>
                <span className="timeline__time">2026-12-10 09:30</span>
                <div>
                  <strong>进入商机池</strong>
                  <p>由园区产业活动名单导入，标记为待初判。</p>
                </div>
              </li>
            </ul>
          </div>
        </section>

        <LeadAiSidebar leadId={leadId} scenario={scenario} />
      </main>
    </div>
  );
}
