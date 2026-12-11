import { test, expect, type Page } from '@playwright/test';

const LEAD_UUID = '7c9f2a54-1b3e-4d68-9a07-5e2f8b1c3d44';
const LEAD_PATH = '/workbench/leads/' + LEAD_UUID;
const LEAD_CODE = 'LEAD-2026-0187';
const DISCLAIMER = 'AI 生成内容，确认后才生效，不会自动对外发送';
const WARNING_BG = 'rgb(255, 248, 232)';
const STATES = ['processing', 'success', 'failure', 'partial_missing_sources'] as const;

async function openState(page: Page, state: string) {
  await page.goto(`${LEAD_PATH}?state=${state}`);
  await expect(page.getByTestId('ai-sidebar')).toBeVisible();
  await expect(page.getByTestId('ai-disclaimer')).toBeVisible();
}

test.describe('AI 初判侧栏四状态视觉契约', () => {
  for (const state of STATES) {
    test(`${state}：顶部提示可见、文案完整、侧栏 400px`, async ({ page }) => {
      await openState(page, state);
      const bar = page.getByTestId('ai-disclaimer');
      await expect(bar).toBeVisible();
      await expect(bar).toContainText(DISCLAIMER);
      await expect(bar).toHaveAttribute('role', 'note');
      await expect(page.getByTestId('ai-sidebar')).toHaveCSS('width', '400px');
    });
  }

  test('路由入参是 UUID 主键，面包屑与线索编号展示业务编号', async ({ page }) => {
    await openState(page, 'success');
    expect(page.url()).toContain(LEAD_UUID);
    const crumb = page.getByRole('navigation', { name: '面包屑' });
    await expect(crumb).toContainText(LEAD_CODE);
    await expect(crumb).not.toContainText(LEAD_UUID);
    await expect(page.locator('.lead-fields')).toContainText(LEAD_CODE);
    await expect(page.locator('.lead-fields')).not.toContainText(LEAD_UUID);
  });

  test('success：低置信恰好 3 行且首行黄色底，信用代码 96% 不算低置信', async ({ page }) => {
    await openState(page, 'success');
    await expect(page.getByTestId('enrich-row-credit_code')).toBeVisible();
    await expect(page.locator('[data-low-confidence="true"]')).toHaveCount(3);
    await expect(page.locator('[data-low-confidence="true"]').first()).toHaveCSS('background-color', WARNING_BG);
    await expect(page.getByTestId('enrich-row-credit_code')).not.toHaveAttribute('data-low-confidence', 'true');
  });

  test('partial_missing_sources：低置信仍 3 行且首行黄色底', async ({ page }) => {
    await openState(page, 'partial_missing_sources');
    await expect(page.locator('[data-low-confidence="true"]')).toHaveCount(3);
    await expect(page.locator('[data-low-confidence="true"]').first()).toHaveCSS('background-color', WARNING_BG);
  });

  test('processing：无字段行，低置信 0 行', async ({ page }) => {
    await openState(page, 'processing');
    await expect(page.locator('[data-low-confidence="true"]')).toHaveCount(0);
  });

  test('failure：无字段行，低置信 0 行，错误与重试可见', async ({ page }) => {
    await openState(page, 'failure');
    await expect(page.locator('[data-low-confidence="true"]')).toHaveCount(0);
    await expect(page.getByTestId('enrich-retry')).toBeVisible();
  });
});