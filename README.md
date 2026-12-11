# 线索详情页「AI 初判」侧栏（clawhunt-2576）

会员空间平台招商工作台 /workbench/leads/:id 右侧 400px 可折叠「AI 初判」侧栏的可运行实现，覆盖两张卡片：

- **企业信息补全**：补全按钮 → 处理中进度 → 字段建议值表格（现值 / 建议值 / 来源 / 置信度），置信度低于 0.6 标黄，行级勾选 + 建议值就地编辑，确认采纳后按响应中的 skipped_fields 用提示条列出被跳过字段。
- **线索初判**：分数 + 分档徽标（A 绿 / B 蓝 / C 橙 / D 灰）、评分卡版本、六维条形图（每维 level 与证据气泡）、missing_info 一键转待办、risk_flags 标签；「修改等级」进入编辑态，六维可改 level、原因必填，保存后展示接口重算分数。
- 侧栏顶部常驻提示：AI 生成内容，确认后才生效，不会自动对外发送。

演示数据全部为虚构企业（星澜智造科技（苏州）有限公司），不含真实个人信息或企业信息。

## 技术栈

React 18 + TypeScript（strict）+ TDesign React 1.19；构建 Vite 5，组件测试 Vitest 2 + @testing-library/react + jsdom，截图 Playwright 1.65 无头 Chromium。依赖版本由 `package-lock.json` 锁定（tdesign-react 1.19.0、@playwright/test 1.65.2、vitest 2.1.9、vite 5.4.21），复现时优先用 `npm ci`。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| src/features/lead-ai/ | 侧栏组件、类型、评分规则、mock 层与样式 |
| src/features/lead-ai/LeadAiSidebar.tsx | 侧栏容器（400px、折叠、顶部提示） |
| src/features/lead-ai/EnrichmentCard.tsx | 卡片一：企业信息补全 |
| src/features/lead-ai/ScorecardCard.tsx | 卡片二：线索初判 |
| src/features/lead-ai/mock/ | 4 场景 mock 数据与 LeadAiApi 实现 |
| src/pages/LeadDetailPage.tsx | 线索详情演示页（含场景切换条） |
| src/__tests__/ | 组件测试（AC2 / AC3 / AC4） |
| scripts/capture-states.mjs | Playwright 4 状态截图脚本 |
| scripts/check_screenshots.py | 截图存在性与非纯色校验，生成 docs/checks/ac-states.log |
| evidence/ | 4 状态整页截图、侧栏特写、字节级截图报告、测试与构建日志 |
| docs/checks/ac-states.log | 机器可读状态校验日志 |

## 安装与运行

```bash
npm ci             # 按 package-lock.json 安装（首次或调整依赖后可用 npm install）
npm run dev        # 本地开发服务，端口 4181
npm run build      # 类型检查 + 生产构建到 dist
npm run preview    # 预览构建产物，端口 4182
```

演示页路由：/workbench/leads/LEAD-2026-0187?state=success。?state 支持 processing、success、failure、partial_missing_sources 四种取值，切换场景也会写回地址栏。

## 测试与校验

```bash
npm run typecheck  # tsc --noEmit，预期退出码 0
npm test           # vitest run，15 个用例
npm run check:shots # 截图存在性 / 尺寸 / 非纯色校验，并重写 docs/checks/ac-states.log
```

测试输出见 evidence/test-output.txt，类型检查输出见 evidence/typecheck-output.txt，构建输出见 evidence/build-output.txt。

## 4 状态截图复跑

先启动预览服务（npm run preview），再在另一个终端执行（地址替换为实际预览地址）：

```bash
node scripts/capture-states.mjs --base <预览服务地址>
python scripts/check_screenshots.py
```

脚本对四个场景各截一张整页图与一张侧栏特写，并把 DOM 实测值（顶部提示可见性、低置信行数与背景色、分档徽标颜色）写入 evidence/capture-report.json。

产物：

| 文件 | 内容 |
| --- | --- |
| evidence/state-1-processing.png | 处理中：进度 62%、步骤列表、顶部提示 |
| evidence/state-2-success.png | 成功：8 字段表格，3 行低置信标黄，采纳按钮 |
| evidence/state-3-failure.png | 失败：上游超时错误与重试按钮 |
| evidence/state-4-partial-missing-sources.png | 部分来源缺失：缺失来源提示条、无来源行 |
| evidence/sidebar-*.png | 对应 4 状态的 400px 侧栏特写 |

## 验收对照

| AC | 实现位置 | 证据 |
| --- | --- | --- |
| 4 种状态各一张截图 | scripts/capture-states.mjs | evidence/state-1..4*.png 与 evidence/sidebar-*.png；docs/checks/ac-states.log |
| 未填原因时保存按钮不可点 | ScorecardCard.tsx 保存按钮 disabled 绑定原因 trim 长度 | src/__tests__/grade-edit.test.tsx 两个用例；evidence/test-output.txt |
| 置信度低于 0.6 行显示黄色标记 | EnrichmentCard.tsx 低置信行样式与置信度徽标 | 截图 evidence/sidebar-2-success.png；unit 断言 enrich-row--low |
| 顶部提示 4 状态都可见 | DisclaimerBar.tsx 常驻 | src/__tests__/sidebar-states.test.tsx 参数化 4 用例 |

## mock 层与真实接口的对接点

当前只有一个 LeadAiApi 接口（src/features/lead-ai/types.ts），mock 实现与真实实现签名一致，替换装配即可接后端：

| 方法 | 建议后端接口 | 说明 |
| --- | --- | --- |
| fetchEnrichment | GET /api/v1/leads/{lead_id}/ai/enrichment | 返回最近一次补全任务快照，含 status/progress/fields |
| runEnrichment | POST /api/v1/leads/{lead_id}/ai/enrichment | 触发补全任务，返回同一快照结构 |
| applyEnrichment | POST /api/v1/leads/{lead_id}/ai/enrichment/apply | 入参逐字段 accepted/value，响应含 applied_fields 与 skipped_fields |
| fetchScorecard | GET /api/v1/leads/{lead_id}/ai/scorecard | 返回分数、分档、版本、六维与 missing_info、risk_flags |
| recalculateScore | POST /api/v1/leads/{lead_id}/ai/scorecard/recalculate | 入参 changes 与 reason，后端按权重重算并回传分数 |
| convertMissingInfo | POST /api/v1/leads/{lead_id}/tasks | 由 missing_info 生成待办，返回新建待办 id |

真实接入时需要补充：登录态与 org_id/site_id 透传、失败重试与幂等键、补全任务的轮询或 SSE 推进度、涉及写操作的操作人审计记录。

## 已知边界

- 只实现侧栏及演示页，未接入真实后端、权限体系与线索详情页其余模块；补全进度用 mock 快照呈现，真实环境应由接口推送。
- 改等级保存后的分数由 mock 按六维加权本地计算（A >= 85、B >= 70、C >= 55、D < 55），真实环境以接口返回为准；编辑态不校验「是否至少改动一维」，改动为零时仍可保存并记录原因。
- 截图脚本需要本机可访问的预览服务地址，脚本内不写死地址；未提供地址时脚本以退出码 2 结束。
- 只在 Chromium 无头浏览器下验证渲染，未做 Firefox/Safari 与移动端适配验证。
