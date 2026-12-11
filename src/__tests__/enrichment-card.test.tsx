import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EnrichmentCard } from '../features/lead-ai/EnrichmentCard';
import { createMockApi } from '../features/lead-ai/mock/mockApi';

function renderCard(scenario: 'success' | 'partial_missing_sources') {
  return render(
    <EnrichmentCard leadId="7c9f2a54-1b3e-4d68-9a07-5e2f8b1c3d44" api={createMockApi(scenario, { delayMs: 0 })} />,
  );
}

describe('AC3 置信度低于 0.6 的字段行显示黄色标记', () => {
  it('成功态下 3 行低置信字段带黄色行样式与低置信角标', async () => {
    renderCard('success');
    await screen.findByTestId('enrich-apply');

    const lowKeys = ['employee_count', 'switchboard_phone', 'decision_maker'];
    for (const key of lowKeys) {
      const row = screen.getByTestId(`enrich-row-${key}`);
      expect(row).toHaveAttribute('data-low-confidence', 'true');
      expect(row).toHaveClass('enrich-row--low');
      expect(screen.getByTestId(`low-flag-${key}`)).toHaveTextContent('低置信');
    }

    expect(screen.getByTestId('confidence-employee_count')).toHaveClass('confidence--low');
    expect(screen.getByTestId('confidence-employee_count')).toHaveTextContent('55%');

    // 高于阈值的行不带黄色标记
    expect(screen.getByTestId('enrich-row-credit_code')).toHaveAttribute('data-low-confidence', 'false');
    expect(screen.getByTestId('enrich-row-credit_code')).not.toHaveClass('enrich-row--low');
  });
});

describe('来源展开与就地编辑', () => {
  it('点击来源按钮展开原文片段与官网链接', async () => {
    const user = userEvent.setup();
    renderCard('success');
    await screen.findByTestId('enrich-apply');

    const sourceButtons = screen.getAllByRole('button', { name: /来源详情$/ });
    expect(sourceButtons.length).toBe(8);

    // 文本类来源展开原文片段
    await user.click(within(screen.getByTestId('enrich-row-credit_code')).getByRole('button'));
    expect(screen.getByTestId('source-row-credit_code')).toHaveTextContent('统一社会信用代码 91320594MA2W8K3X7Q');

    // 官网类来源展开可点击的官网链接
    await user.click(within(screen.getByTestId('enrich-row-industry_tag')).getByRole('button'));
    expect(screen.getByRole('link', { name: '打开官网页面' })).toHaveAttribute('target', '_blank');
    expect(screen.getByTestId('source-row-industry_tag')).toHaveTextContent('公司聚焦工业自动化产线');
  });

  it('建议值可就地编辑，确认采纳后显示采纳结果', async () => {
    const user = userEvent.setup();
    renderCard('success');
    await screen.findByTestId('enrich-apply');

    const input = screen.getByDisplayValue('1,200 万元');
    await user.clear(input);
    await user.type(input, '1,500 万元');

    await user.click(screen.getByRole('button', { name: /确认采纳/ }));
    expect(await screen.findByText('已采纳 8 个字段')).toBeVisible();
  });

  it('取消勾选的行不参与采纳', async () => {
    const user = userEvent.setup();
    renderCard('success');
    await screen.findByTestId('enrich-apply');

    await user.click(screen.getByRole('checkbox', { name: '采纳 企业官网' }));
    await user.click(screen.getByRole('button', { name: /确认采纳/ }));
    expect(await screen.findByText('已采纳 7 个字段')).toBeVisible();
  });
});
