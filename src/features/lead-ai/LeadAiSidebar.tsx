import { useMemo, useState } from 'react';
import { Button } from 'tdesign-react';
import { DisclaimerBar } from './DisclaimerBar';
import { EnrichmentCard } from './EnrichmentCard';
import { ScorecardCard } from './ScorecardCard';
import { createMockApi } from './mock/mockApi';
import type { LeadAiApi, ScenarioKey } from './types';
import './lead-ai.css';

export interface LeadAiSidebarProps {
  leadId: string;
  scenario?: ScenarioKey;
  /** 注入自定义 API（默认按场景创建 mock），单元测试传 0 延迟实现 */
  api?: LeadAiApi;
  defaultCollapsed?: boolean;
}

export function LeadAiSidebar({
  leadId,
  scenario = 'success',
  api,
  defaultCollapsed = false,
}: LeadAiSidebarProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const client = useMemo(() => api ?? createMockApi(scenario), [api, scenario]);

  return (
    <aside
      className={collapsed ? 'ai-sidebar ai-sidebar--collapsed' : 'ai-sidebar'}
      data-testid="ai-sidebar"
      data-scenario={scenario}
      data-collapsed={collapsed ? 'true' : 'false'}
      aria-label="AI 初判侧栏"
    >
      <div className="ai-sidebar__header">
        {collapsed ? (
          <span className="ai-sidebar__collapsed-title">AI</span>
        ) : (
          <div className="ai-sidebar__heading">
            <h2>AI 初判</h2>
            <span className="ai-sidebar__badge">Beta</span>
          </div>
        )}
        <Button tag="button"
          size="small"
          variant="text"
          aria-label={collapsed ? '展开 AI 初判侧栏' : '折叠 AI 初判侧栏'}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((value) => !value)}
          data-testid="toggle-sidebar"
        >
          {collapsed ? '展开' : '收起'}
        </Button>
      </div>

      <DisclaimerBar compact={collapsed} />

      {!collapsed && (
        <div className="ai-sidebar__body">
          <EnrichmentCard leadId={leadId} api={client} />
          <ScorecardCard leadId={leadId} api={client} />
          <p className="ai-sidebar__footnote">
            生成结果写入前不会对外发送；采纳与等级调整均记录操作人、时间与原因。
          </p>
        </div>
      )}
    </aside>
  );
}
