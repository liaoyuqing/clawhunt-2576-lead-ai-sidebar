import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LeadAiSidebar } from '../features/lead-ai/LeadAiSidebar';
import { DISCLAIMER_TEXT } from '../features/lead-ai/DisclaimerBar';
import { createMockApi } from '../features/lead-ai/mock/mockApi';
import type { ScenarioKey } from '../features/lead-ai/types';

const SCENARIOS: ScenarioKey[] = ['processing', 'success', 'failure', 'partial_missing_sources'];

const STATE_MARKER: Record<ScenarioKey, string> = {
  processing: 'enrich-progress',
  success: 'enrich-apply',
  failure: 'enrich-failed',
  partial_missing_sources: 'enrich-missing-sources',
};

function renderSidebar(scenario: ScenarioKey) {
  return render(
    <LeadAiSidebar
      leadId="7c9f2a54-1b3e-4d68-9a07-5e2f8b1c3d44"
      scenario={scenario}
      api={createMockApi(scenario, { delayMs: 0 })}
    />,
  );
}

describe('AC4 顶部「确认后才生效」提示在 4 种状态下都可见', () => {
  it.each(SCENARIOS)('状态 %s：提示条可见且文案完整', async (scenario) => {
    renderSidebar(scenario);

    // 等对应状态渲染完成，确认提示条不是只在加载态短暂出现
    await screen.findByTestId(STATE_MARKER[scenario]);

    const banner = screen.getByTestId('ai-disclaimer');
    expect(banner).toBeVisible();
    expect(banner).toHaveTextContent(DISCLAIMER_TEXT);
    expect(banner).toHaveAttribute('role', 'note');
  });

  it('折叠侧栏后提示条仍在文档中（紧凑形态）', async () => {
    const user = userEvent.setup();
    renderSidebar('success');
    await screen.findByTestId('enrich-apply');

    await user.click(screen.getByRole('button', { name: '折叠 AI 初判侧栏' }));

    const sidebar = screen.getByTestId('ai-sidebar');
    expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    const banner = screen.getByTestId('ai-disclaimer');
    expect(banner).toHaveClass('ai-disclaimer--compact');
    expect(banner).toHaveTextContent(DISCLAIMER_TEXT);
  });
});

describe('四种状态的关键视图', () => {
  it('处理中：展示进度百分比与任务步骤', async () => {
    renderSidebar('processing');
    const progress = await screen.findByTestId('enrich-progress');
    expect(progress).toHaveAttribute('data-progress', '62');
    expect(screen.getByText('正在检索公开来源，已完成 2/5 步。')).toBeVisible();
    expect(screen.getByTestId('step-industry')).toHaveTextContent('匹配行业标签');
  });

  it('失败：展示错误原因与重试按钮', async () => {
    renderSidebar('failure');
    expect(await screen.findByText(/公开数据源响应超时/)).toBeVisible();
    expect(screen.getByRole('button', { name: '重试' })).toBeEnabled();
  });

  it('成功：展示补全状态、表格与分档徽标', async () => {
    renderSidebar('success');
    await screen.findByTestId('enrich-apply');
    expect(screen.getByTestId('enrich-status')).toHaveTextContent('已完成');
    const badge = await screen.findByTestId('grade-badge');
    expect(badge).toHaveTextContent('B 档');
    expect(screen.getByTestId('score-version')).toHaveTextContent('scorecard-v2.3');
  });

  it('部分来源缺失：展示缺失来源提示，采纳后列出被跳过字段', async () => {
    const user = userEvent.setup();
    renderSidebar('partial_missing_sources');
    await screen.findByTestId('enrich-missing-sources');
    expect(screen.getByTestId('enrich-status')).toHaveTextContent('部分来源缺失');

    await user.click(screen.getByRole('button', { name: /确认采纳/ }));
    expect(await screen.findByText(/有 2 个字段被跳过/)).toBeVisible();
    expect(screen.getAllByText(/来源缺失，需人工核实后手工采纳/)).toHaveLength(2);
  });
});
