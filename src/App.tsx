import { useEffect, useState } from 'react';
import { LeadDetailPage } from './pages/LeadDetailPage';
import type { ScenarioKey } from './features/lead-ai/types';

const DEFAULT_LEAD_ID = 'LEAD-2026-0187';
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
