import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LeadAiSidebar } from '../features/lead-ai/LeadAiSidebar';
import { createMockApi } from '../features/lead-ai/mock/mockApi';

function renderSuccess() {
  return render(
    <LeadAiSidebar
      leadId="7c9f2a54-1b3e-4d68-9a07-5e2f8b1c3d44"
      scenario="success"
      api={createMockApi('success', { delayMs: 0 })}
    />,
  );
}

async function openEditor(user: ReturnType<typeof userEvent.setup>) {
  renderSuccess();
  await screen.findByTestId('enrich-apply');
  await user.click(await screen.findByRole('button', { name: '修改等级' }));
  return screen.findByTestId('grade-editor');
}

function levelInput(key: string) {
  return within(screen.getByTestId(`level-select-${key}`)).getByRole('textbox') as HTMLInputElement;
}

function reasonInput(key: string) {
  return within(screen.getByTestId(`reason-${key}`)).getByRole('textbox');
}

async function pickLevel(user: ReturnType<typeof userEvent.setup>, key: string, label: string) {
  await user.click(levelInput(key));
  const options = Array.from(document.querySelectorAll('.t-select-option')).filter(
    (option) => option.textContent === label,
  );
  await user.click(options[options.length - 1] as HTMLElement);
}

describe('AC2 逐维原因未填时保存按钮不可点', () => {
  it('改一维未填该维原因：保存禁用，点击也不触发重算', async () => {
    const user = userEvent.setup();
    await openEditor(user);
    await pickLevel(user, 'scale', 'L5 很强');
    const saveButton = screen.getByRole('button', { name: '保存并重算' });
    expect(saveButton).toBeDisabled();
    await user.click(saveButton);
    expect(screen.queryByText(/接口重算分数/)).not.toBeInTheDocument();
  });

  it('填上该维原因后启用，保存后显示接口重算分数与较调整前', async () => {
    const user = userEvent.setup();
    await openEditor(user);
    await pickLevel(user, 'scale', 'L5 很强');
    const saveButton = screen.getByRole('button', { name: '保存并重算' });
    await user.type(reasonInput('scale'), '电话核实后确认人数与营收均高于申报口径');
    expect(saveButton).toBeEnabled();
    await user.click(saveButton);
    await waitFor(() => expect(screen.getByText(/接口重算分数/)).toBeVisible());
    expect(screen.getByText(/较调整前/)).toBeVisible();
  });

  it('改两维只填一维原因：仍禁用；补齐第二维原因后启用', async () => {
    const user = userEvent.setup();
    await openEditor(user);
    await pickLevel(user, 'scale', 'L5 很强');
    await pickLevel(user, 'budget', 'L4 较强');
    const saveButton = screen.getByRole('button', { name: '保存并重算' });
    await user.type(reasonInput('scale'), '规模上调：人数与营收按年报核实');
    expect(saveButton).toBeDisabled();
    await user.type(reasonInput('budget'), '预算上调：公开招标文件显示年度预算更高');
    expect(saveButton).toBeEnabled();
  });

  it('原因只有空格时仍禁用保存', async () => {
    const user = userEvent.setup();
    await openEditor(user);
    await pickLevel(user, 'chain', 'L3 一般');
    await user.type(reasonInput('chain'), '   ');
    expect(screen.getByRole('button', { name: '保存并重算' })).toBeDisabled();
  });

  it('一维都没改时：只填原因也不可保存', async () => {
    const user = userEvent.setup();
    await openEditor(user);
    await user.type(reasonInput('reach'), '补充说明，但未改等级');
    expect(screen.getByRole('button', { name: '保存并重算' })).toBeDisabled();
  });
});