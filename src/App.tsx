import { useEffect, useState } from 'react';
import { LeadDetailPage } from './pages/LeadDetailPage';
import type { ScenarioKey } from './features/lead-ai/types';

// 路由使用 UUID 主键；LEAD-2026-0187 是业务编号，只在页面展示
const DEFAULT_LEAD_ID = '7c9f2a54-1b3e-4d68-9a07-5e2f8b1c3d44';
const SCENARIOS: ScenarioKey[] = ['processing', 'success', 'failure', 'partial_missing_sources'];

interface RouteState {
  leadId: string;
  scenario: ScenarioKey;
}

function parseRoute(): RouteState {
  const match = /^\/workbench\/leads\/([^/?#]+)/.exec(window.location.pathname);
  const params = new URLSearchParams(window.location.search);
  const scenarioParam = params.get('state') as ScenarioKey | null;
  return {
    leadId: match ? decodeURIComponent(match[1]) : DEFAULT_LEAD_ID,
    scenario: scenarioParam && SCENARIOS.includes(scenarioParam) ? scenarioParam : 'success',
  };
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() => parseRoute());

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const changeScenario = (scenario: ScenarioKey) => {
    const url = new URL(window.location.href);
    url.searchParams.set('state', scenario);
    window.history.replaceState(null, '', url.toString());
    setRoute((prev) => ({ ...prev, scenario }));
  };

  const pathMatched = /^\/workbench\/leads\/[^/?#]+/.test(window.location.pathname);

  if (!pathMatched) {
    return (
      <div className="route-fallback">
        <h1>招商工作台 · 线索详情演示</h1>
        <p>
          当前路径未匹配线索详情路由。请打开
          <code>/workbench/leads/{DEFAULT_LEAD_ID}</code>
          查看「AI 初判」侧栏。
        </p>
      </div>
    );
  }

  return (
    <LeadDetailPage leadId={route.leadId} scenario={route.scenario} onScenarioChange={changeScenario} />
  );
}
