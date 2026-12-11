#!/usr/bin/env node
// 4 状态截图：启动本地 preview 服务，用 Playwright 无头 Chromium 渲染 /workbench/leads/:id 并逐状态截屏。
// 用法：node scripts/capture-states.mjs --base <预览服务地址>
//   或：CAPTURE_BASE_URL=<预览服务地址> node scripts/capture-states.mjs
// 预览服务地址由调用方提供（不写死本机地址），默认端口见 package.json 的 preview 脚本。
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const SCENARIOS = [
  { key: 'processing', label: '处理中', file: 'state-1-processing.png', detail: 'sidebar-1-processing.png', marker: 'enrich-progress' },
  { key: 'success', label: '成功', file: 'state-2-success.png', detail: 'sidebar-2-success.png', marker: 'enrich-apply' },
  { key: 'failure', label: '失败', file: 'state-3-failure.png', detail: 'sidebar-3-failure.png', marker: 'enrich-failed' },
  { key: 'partial_missing_sources', label: '部分来源缺失', file: 'state-4-partial-missing-sources.png', detail: 'sidebar-4-partial-missing-sources.png', marker: 'enrich-missing-sources' },
];

// 路由用 UUID 主键；LEAD-2026-0187 是界面上展示的业务编号
const LEAD_ID = '7c9f2a54-1b3e-4d68-9a07-5e2f8b1c3d44';
const DISCLAIMER = 'AI 生成内容，确认后才生效，不会自动对外发送';

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--base') opts.base = argv[i + 1];
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const baseUrl = opts.base || process.env.CAPTURE_BASE_URL;
if (!baseUrl) {
  console.error('缺少预览服务地址：请用 --base <地址> 或环境变量 CAPTURE_BASE_URL 指定。');
  process.exit(2);
}

const root = path.resolve(import.meta.dirname, '..');
const evidenceDir = path.join(root, 'evidence');
fs.mkdirSync(evidenceDir, { recursive: true });

async function waitForServer(url, timeoutMs = 120000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (res.ok) return true;
    } catch {
      // 服务尚未就绪，继续等待
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

const preview = spawn('npm', ['run', 'preview'], { cwd: root, shell: true, stdio: 'ignore', windowsHide: true });

// 报告只记录站内路径，不记录服务地址
const report = { capturedAt: new Date().toISOString(), states: [] };
let exitCode = 0;
let browser;

try {
  const ready = await waitForServer(baseUrl);
  if (!ready) throw new Error('预览服务在 120 秒内未就绪：' + baseUrl);

  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });

  for (const scenario of SCENARIOS) {
    const url = baseUrl.replace(/\/?$/, '') + '/workbench/leads/' + LEAD_ID + '?state=' + scenario.key;
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.getByTestId(scenario.marker).waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(400);

    const disclaimerVisible = await page.getByTestId('ai-disclaimer').isVisible();
    const disclaimerText = (await page.getByTestId('ai-disclaimer').innerText()).trim();
    const bannerText = (await page.getByTestId('ai-disclaimer').textContent()) || '';

    const lowRows = await page.locator('[data-testid^="enrich-row-"][data-low-confidence="true"]').count();
    const lowFlags = await page.locator('[data-testid^="low-flag-"]').count();
    const lowRowColors = [];
    if (lowRows > 0) {
      const rows = page.locator('[data-testid^="enrich-row-"][data-low-confidence="true"]');
      for (let i = 0; i < lowRows; i += 1) {
        lowRowColors.push(await rows.nth(i).evaluate((node) => getComputedStyle(node).backgroundColor));
      }
    }

    const badge = page.getByTestId('grade-badge');
    const badgeCount = await badge.count();
    const badgeGrade = badgeCount ? await badge.first().getAttribute('data-grade') : null;
    const badgeColor = badgeCount ? await badge.first().evaluate((node) => getComputedStyle(node).backgroundColor) : null;
    const badgeText = badgeCount ? (await badge.first().textContent()) || '' : '';

    const file = path.join(evidenceDir, scenario.file);
    await page.screenshot({ path: file, fullPage: true });
    const stat = fs.statSync(file);

    // 侧栏特写：400px 侧栏元素级截图，便于逐项核对表格黄标、徽标、顶栏提示
    const detailFile = path.join(evidenceDir, scenario.detail);
    await page.getByTestId('ai-sidebar').screenshot({ path: detailFile });
    const detailStat = fs.statSync(detailFile);

    const view = await page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }));
    const sideBarWidth = await page.getByTestId('ai-sidebar').evaluate((node) => node.getBoundingClientRect().width);

    report.states.push({
      key: scenario.key,
      label: scenario.label,
      route: '/workbench/leads/' + LEAD_ID + '?state=' + scenario.key,
      file: path.relative(root, file).replace(/\\/g, '/'),
      bytes: stat.size,
      viewport: view,
      sidebarWidth: sideBarWidth,
      disclaimerVisible,
      disclaimerText: bannerText.trim() || disclaimerText,
      lowConfidenceRows: lowRows,
      lowConfidenceFlags: lowFlags,
      lowRowBackground: lowRowColors,
      badge: { count: badgeCount, grade: badgeGrade, color: badgeColor, text: badgeText },
    });
    console.log('[shot] ' + scenario.key + ' -> ' + scenario.file + ' (' + stat.size + ' bytes) rows=' + lowRows);
  }
} catch (error) {
  exitCode = 1;
  report.error = String((error && error.message) || error);
  console.error('[capture] 失败：' + report.error);
} finally {
  if (browser) await browser.close();
  preview.kill();
  fs.writeFileSync(path.join(evidenceDir, 'capture-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log('[capture] 报告 -> evidence/capture-report.json');
}

process.exit(exitCode);
