import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LeadAiSidebar } from '../features/lead-ai/LeadAiSidebar';
import { createMockApi } from '../features/lead-ai/mock/mockApi';

function renderSuccess() {
  return render(
    <LeadAiSidebar
      leadId="LEAD-2026-0187"
      scenario="success"
      api={createMockApi('success', { delayMs: 0 })}
    />,
  );
}

describe('AC2 修改等级未填原因时保存按钮不可点', () => {
  it('进入编辑态后保存按钮禁用；填写原因后启用；保存后显示接口重算分数', async () => {
    const user = userEvent.setup();
    renderSuccess();

    await screen.findByTestId('enrich-apply');
    await user.click(await screen.findByRole('button', { name: '修改等级' }));

    const saveButton = await screen.findByRole('button', { name: '保存并重算' });
    expect(saveButton).toBeDisabled();

    // 原因留空时点击也不会触发重算
    await user.click(saveButton);
    expect(screen.queryByText(/接口重算分数/)).not.toBeInTheDocument();

    const reason = screen.getByLabelText('调整原因（必填）');
    await user.type(reason, '电话核实后确认最终决策人为总经理，上调决策链等级');
    expect(saveButton).toBeEnabled();

    await user.click(saveButton);
    await waitFor(() => {
      expect(screen.getByText(/接口重算分数/)).toBeVisible();
    });
    expect(screen.getByText(/较调整前/)).toBeVisible();
  });

  it('原因只输入空格时仍然禁用保存', async () => {
    const user = userEvent.setup();
    renderSuccess();
    await screen.findByTestId('enrich-apply');
    await user.click(await screen.findByRole('button', { name: '修改等级' }));

    const saveButton = screen.getByRole('button', { name: '保存并重算' });
    const reason = screen.getByLabelText('调整原因（必填）');
    await user.type(reason, '   ');
    expect(saveButton).toBeDisabled();
  });
});
