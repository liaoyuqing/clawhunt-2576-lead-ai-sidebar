import { Fragment, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Input, Progress, Tag } from 'tdesign-react';
import { formatPercent, isLowConfidence } from './format';
import type { ApplyResult, EnrichmentField, EnrichmentSnapshot, LeadAiApi } from './types';

interface EnrichmentCardProps {
  leadId: string;
  api: LeadAiApi;
}

interface DecisionState {
  accepted: boolean;
  value: string;
}

function buildDecisions(fields: EnrichmentField[]): Record<string, DecisionState> {
  const next: Record<string, DecisionState> = {};
  for (const field of fields) {
    next[field.key] = { accepted: true, value: field.suggestedValue };
  }
  return next;
}

function statusText(snapshot: EnrichmentSnapshot | null): string {
  if (!snapshot) return '待开始';
  if (snapshot.status === 'running') return '处理中';
  if (snapshot.status === 'failed') return '失败';
  const missing = snapshot.fields.filter((field) => !field.source).length;
  return missing > 0 ? '部分来源缺失' : '已完成';
}

function statusTheme(snapshot: EnrichmentSnapshot | null): 'default' | 'primary' | 'success' | 'warning' | 'danger' {
  if (!snapshot) return 'default';
  if (snapshot.status === 'running') return 'primary';
  if (snapshot.status === 'failed') return 'danger';
  if (snapshot.fields.some((field) => !field.source)) return 'warning';
  return 'success';
}

export function EnrichmentCard({ leadId, api }: EnrichmentCardProps) {
  const [snapshot, setSnapshot] = useState<EnrichmentSnapshot | null>(null);
  const [decisions, setDecisions] = useState<Record<string, DecisionState>>({});
  const [expandedSource, setExpandedSource] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [applyResult, setApplyResult] = useState<ApplyResult | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const applySnapshot = (next: EnrichmentSnapshot) => {
    setSnapshot(next);
    setDecisions(buildDecisions(next.fields));
    setExpandedSource(null);
    setApplyResult(null);
    setApplyError(null);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .fetchEnrichment(leadId)
      .then((next) => {
        if (!cancelled) applySnapshot(next);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setApplyError(error instanceof Error ? error.message : '补全任务加载失败');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // api 与 leadId 变化时重新拉取
  }, [api, leadId]);

  const missingSourceFields = useMemo(
    () => (snapshot ? snapshot.fields.filter((field) => !field.source) : []),
    [snapshot],
  );

  const selectedCount = useMemo(
    () => Object.values(decisions).filter((decision) => decision.accepted).length,
    [decisions],
  );

  const handleRun = async () => {
    setBusy(true);
    setApplyError(null);
    try {
      const next = await api.runEnrichment(leadId);
      applySnapshot(next);
    } catch (error: unknown) {
      setApplyError(error instanceof Error ? error.message : '补全任务启动失败');
    } finally {
      setBusy(false);
    }
  };

  const handleRetry = async () => {
    setRetryAttempt((attempt) => attempt + 1);
    await handleRun();
  };

  const updateDecision = (key: string, patch: Partial<DecisionState>) => {
    setDecisions((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? { accepted: true, value: '' }), ...patch },
    }));
  };

  const handleApply = async () => {
    setApplying(true);
    setApplyError(null);
    try {
      const result = await api.applyEnrichment(
        leadId,
        Object.entries(decisions).map(([fieldKey, decision]) => ({
          fieldKey,
          accepted: decision.accepted,
          value: decision.value,
        })),
      );
      setApplyResult(result);
    } catch (error: unknown) {
      setApplyError(error instanceof Error ? error.message : '确认采纳失败，请稍后重试');
    } finally {
      setApplying(false);
    }
  };

  const fields = snapshot?.fields ?? [];
  const lowConfidenceCount = fields.filter((field) => isLowConfidence(field.confidence)).length;

  return (
    <section className="ai-card" data-testid="enrichment-card">
      <header className="ai-card__header">
        <div>
          <h3 className="ai-card__title">企业信息补全</h3>
          <p className="ai-card__subtitle">从公开来源生成建议值，逐项确认后才写入线索档案</p>
        </div>
        <div className="ai-card__status" data-testid="enrich-status">
          <Tag theme={statusTheme(snapshot)} variant="light" size="small">
            {statusText(snapshot)}
          </Tag>
        </div>
      </header>

      {loading && (
        <div className="ai-loading" data-testid="enrich-loading">
          正在加载补全任务…
        </div>
      )}

      {!loading && applyError && (
        <Alert theme="error" title="补全任务请求失败" message={applyError} data-testid="enrich-request-error" />
      )}

      {!loading && !snapshot && (
        <div className="ai-empty">
          <p>尚未为该线索生成公开信息建议值。</p>
          <Button tag="button" theme="primary" onClick={handleRun} loading={busy} data-testid="enrich-start">
            补全公开信息
          </Button>
        </div>
      )}

      {!loading && snapshot?.status === 'running' && (
        <div className="enrich-progress" data-testid="enrich-progress" data-progress={snapshot.progress}>
          <Progress theme="line" percentage={snapshot.progress} label={`${snapshot.progress}%`} />
          <p className="enrich-progress__hint">正在检索公开来源，已完成 {snapshot.steps.filter((step) => step.status === 'done').length}/5 步。</p>
          <ol className="enrich-steps">
            {snapshot.steps.map((step) => (
              <li key={step.key} className={`enrich-step enrich-step--${step.status}`} data-testid={`step-${step.key}`}>
                <span className="enrich-step__dot" aria-hidden="true" />
                <span>{step.label}</span>
                <span className="enrich-step__state">
                  {step.status === 'done' ? '完成' : step.status === 'active' ? '进行中' : '等待'}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {!loading && snapshot?.status === 'failed' && snapshot.error && (
        <div className="enrich-failed" data-testid="enrich-failed">
          <Alert
            theme="error"
            title={`补全失败：${snapshot.error.code}`}
            message={
              retryAttempt > 0
                ? `${snapshot.error.message}（第 ${retryAttempt} 次重试仍失败，请稍后再试或改用人工补全）`
                : snapshot.error.message
            }
          />
          <div className="enrich-failed__actions">
            <Button tag="button" theme="primary" variant="outline" loading={busy} onClick={handleRetry} data-testid="enrich-retry">
              重试
            </Button>
            <span className="ai-muted">已完成字段不会重复写入；失败原因会记入任务日志。</span>
          </div>
        </div>
      )}

      {!loading && snapshot?.status === 'succeeded' && (
        <>
          {missingSourceFields.length > 0 && (
            <Alert
              theme="warning"
              title={`${missingSourceFields.length} 个字段未找到可引用来源`}
              message={`${missingSourceFields.map((field) => field.label).join('、')}：采纳时会被跳过，可人工核实后手工写入。`}
              data-testid="enrich-missing-sources"
            />
          )}

          <div className="enrich-summary">
            <span>
              共 {fields.length} 个字段，低置信 <strong>{lowConfidenceCount}</strong> 个（阈值 0.6）
            </span>
            <span className="ai-muted">已选 {selectedCount} 项</span>
          </div>

          <div className="enrich-table-wrap">
            <table className="enrich-table">
              <caption className="sr-only">字段补全建议值，可逐行采纳与就地编辑</caption>
              <thead>
                <tr>
                  <th scope="col" className="col-check">
                    采纳
                  </th>
                  <th scope="col" className="col-field">字段</th>
                  <th scope="col" className="col-current">现值</th>
                  <th scope="col" className="col-suggested">建议值</th>
                  <th scope="col" className="col-source">来源</th>
                  <th scope="col" className="col-confidence">置信度</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((field) => {
                  const decision = decisions[field.key] ?? { accepted: true, value: field.suggestedValue };
                  const low = isLowConfidence(field.confidence);
                  return (
                    <Fragment key={field.key}>
                      <tr
                        className={low ? 'enrich-row enrich-row--low' : 'enrich-row'}
                        data-testid={`enrich-row-${field.key}`}
                        data-low-confidence={low ? 'true' : 'false'}
                      >
                        <td className="col-check">
                          <label className="row-check">
                            <input
                              type="checkbox"
                              checked={decision.accepted}
                              aria-label={`采纳 ${field.label}`}
                              onChange={(event) =>
                                updateDecision(field.key, { accepted: event.target.checked })
                              }
                            />
                          </label>
                        </td>
                        <td>
                          <div className="field-label">{field.label}</div>
                          {low && (
                            <span className="low-flag" data-testid={`low-flag-${field.key}`}>
                              低置信
                            </span>
                          )}
                        </td>
                        <td className="cell-current">{field.currentValue}</td>
                        <td className="cell-suggested">
                          <Input
                            size="small"
                            value={decision.value}
                            disabled={!decision.accepted}
                            aria-label={`${field.label}建议值`}
                            onChange={(value) => updateDecision(field.key, { value: String(value) })}
                          />
                        </td>
                        <td>
                          {field.source ? (
                            <button
                              type="button"
                              className="source-toggle"
                              aria-label={`${field.label}来源详情`}
                              aria-expanded={expandedSource === field.key}
                              onClick={() =>
                                setExpandedSource((current) => (current === field.key ? null : field.key))
                              }
                            >
                              {field.source.kind === 'official_site' ? '官网' : '摘要'}
                              <span className="source-toggle__caret" aria-hidden="true">
                                {expandedSource === field.key ? '▴' : '▾'}
                              </span>
                            </button>
                          ) : (
                            <span className="source-missing">未找到来源</span>
                          )}
                        </td>
                        <td>
                          <span
                            className={low ? 'confidence confidence--low' : 'confidence'}
                            data-testid={`confidence-${field.key}`}
                          >
                            {formatPercent(field.confidence)}
                          </span>
                        </td>
                      </tr>
                      {expandedSource === field.key && field.source && (
                        <tr className="source-row" data-testid={`source-row-${field.key}`}>
                          <td colSpan={6}>
                            <div className="source-panel">
                              <div className="source-panel__head">
                                <strong>{field.source.label}</strong>
                                <span className="ai-muted">抓取于 {field.source.fetchedAt.replace('T', ' ').slice(0, 16)}</span>
                              </div>
                              {field.source.snippet && <p className="source-panel__snippet">{field.source.snippet}</p>}
                              {field.source.url && (
                                <a
                                  className="source-panel__link"
                                  href={field.source.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                >
                                  打开官网页面
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {applyResult && applyResult.skippedFields.length > 0 && (
            <Alert
              theme="warning"
              title={`有 ${applyResult.skippedFields.length} 个字段被跳过，未写入线索档案`}
              message={
                <ul className="skipped-list" data-testid="skipped-fields">
                  {applyResult.skippedFields.map((item) => (
                    <li key={item.fieldKey} data-testid={`skipped-${item.fieldKey}`}>
                      <strong>{item.fieldLabel}</strong>：{item.reason}
                    </li>
                  ))}
                </ul>
              }
              data-testid="apply-skipped"
            />
          )}

          {applyResult && (
            <Alert
              theme={applyResult.skippedFields.length > 0 ? 'info' : 'success'}
              title={`已采纳 ${applyResult.appliedFields.length} 个字段`}
              message={
                applyResult.appliedFields.length > 0
                  ? '写入后可在线索档案中查看变更记录，本次操作已记录操作人。'
                  : '本次没有字段写入，请检查采纳勾选与建议值。'
              }
              data-testid="apply-result"
            />
          )}

          <footer className="enrich-footer">
            <span className="ai-muted">勾选并编辑建议值后确认采纳</span>
            <Button tag="button"
              theme="primary"
              disabled={selectedCount === 0 || applying}
              loading={applying}
              onClick={handleApply}
              data-testid="enrich-apply"
            >
              确认采纳（{selectedCount}）
            </Button>
          </footer>
        </>
      )}

      {!loading && snapshot?.status === 'idle' && (
        <div className="ai-empty">
          <p>尚未为该线索生成公开信息建议值。</p>
          <Button tag="button" theme="primary" onClick={handleRun} loading={busy} data-testid="enrich-start">
            补全公开信息
          </Button>
        </div>
      )}
    </section>
  );
}
