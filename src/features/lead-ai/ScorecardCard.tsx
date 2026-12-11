import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Input, Select, Tag, Tooltip } from 'tdesign-react';
import { formatScoreDelta } from './format';
import { GRADE_META, LEVEL_LABEL, gradeFromScore, weightedScore } from './grade';
import { GradeBadge } from './GradeBadge';
import type { LeadAiApi, RiskLevel, Scorecard, ScoreRecalculation } from './types';

interface ScorecardCardProps {
  leadId: string;
  api: LeadAiApi;
}

const LEVEL_OPTIONS = [5, 4, 3, 2, 1].map((level) => ({
  label: LEVEL_LABEL[level],
  value: level,
}));

const RISK_THEME: Record<RiskLevel, 'danger' | 'warning' | 'default'> = {
  high: 'danger',
  medium: 'warning',
  low: 'default',
};

function formatTime(iso: string): string {
  return iso.replace('T', ' ').slice(0, 16);
}

export function ScorecardCard({ leadId, api }: ScorecardCardProps) {
  const [card, setCard] = useState<Scorecard | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftLevels, setDraftLevels] = useState<Record<string, number>>({});
  const [draftReasons, setDraftReasons] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [recalc, setRecalc] = useState<ScoreRecalculation | null>(null);
  const [converted, setConverted] = useState<string[]>([]);
  const [taskMessage, setTaskMessage] = useState<string | null>(null);
  const [taskBusy, setTaskBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .fetchScorecard(leadId)
      .then((next) => {
        if (!cancelled) setCard(next);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : '评分卡加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, leadId]);

  const changedDimensions = useMemo(() => {
    if (!card) return [];
    return card.dimensions
      .filter((dimension) => (draftLevels[dimension.key] ?? dimension.level) !== dimension.level)
      .map((dimension) => ({
        key: dimension.key,
        level: draftLevels[dimension.key] ?? dimension.level,
        reason: (draftReasons[dimension.key] ?? '').trim(),
      }));
  }, [card, draftLevels, draftReasons]);

  // 逐维原因：至少要改动一维，且每个改动维度都必须有非空原因
  const canSave = changedDimensions.length > 0 && changedDimensions.every((change) => change.reason.length > 0);

  const enterEditMode = () => {
    if (!card) return;
    const next: Record<string, number> = {};
    for (const dimension of card.dimensions) next[dimension.key] = dimension.level;
    setDraftLevels(next);
    setDraftReasons({});
    setSaveError(null);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setDraftReasons({});
    setSaveError(null);
  };

  const saveEdits = async () => {
    if (!card || !canSave) return;
    setSaving(true);
    setSaveError(null);
    try {
      const result = await api.recalculateScore({
        leadId,
        changes: changedDimensions.map((change) => ({ ...change })),
      });
      setRecalc(result);
      setCard((prev) =>
        prev
          ? {
              ...prev,
              score: result.score,
              grade: result.grade,
              dimensions: result.dimensions,
              evaluatedAt: result.recalculatedAt,
            }
          : prev,
      );
      setEditing(false);
      setDraftReasons({});
    } catch (error: unknown) {
      setSaveError(error instanceof Error ? error.message : '保存失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  };

  const convertToTasks = async (keys: string[]) => {
    setTaskBusy(true);
    setTaskMessage(null);
    try {
      const result = await api.convertMissingInfo(leadId, keys);
      setConverted((prev) => Array.from(new Set([...prev, ...keys])));
      setTaskMessage(`已创建 ${result.created} 条待办：${result.taskIds.join('、')}`);
    } catch (error: unknown) {
      setTaskMessage(error instanceof Error ? error.message : '转待办失败，请稍后重试');
    } finally {
      setTaskBusy(false);
    }
  };

  if (loading) {
    return (
      <section className="ai-card" data-testid="scorecard-card">
        <header className="ai-card__header">
          <h3 className="ai-card__title">线索初判</h3>
        </header>
        <div className="ai-loading">正在加载评分卡…</div>
      </section>
    );
  }

  if (loadError || !card) {
    return (
      <section className="ai-card" data-testid="scorecard-card">
        <header className="ai-card__header">
          <h3 className="ai-card__title">线索初判</h3>
        </header>
        <Alert theme="error" title="评分卡加载失败" message={loadError ?? '评分卡数据为空'} />
      </section>
    );
  }

  const meta = GRADE_META[card.grade];
  const previewScore = editing ? weightedScore(
    card.dimensions.map((dimension) => ({
      weight: dimension.weight,
      level: draftLevels[dimension.key] ?? dimension.level,
    })),
  ) : card.score;

  return (
    <section className="ai-card" data-testid="scorecard-card" data-grade={card.grade}>
      <header className="ai-card__header">
        <div>
          <h3 className="ai-card__title">线索初判</h3>
          <p className="ai-card__subtitle">六维评分卡 · 结果仅供招商同学参考</p>
        </div>
        <Tag variant="outline" size="small" data-testid="score-version">
          {card.version}
        </Tag>
      </header>

      <div className="score-hero">
        <div className="score-hero__value">
          <span data-testid="score-value">{card.score}</span>
          <span className="score-hero__max">/100</span>
        </div>
        <div className="score-hero__meta">
          <GradeBadge grade={card.grade} />
          <p className="score-hero__desc">{meta.description}</p>
          <p className="ai-muted">评估于 {formatTime(card.evaluatedAt)}</p>
        </div>
      </div>

      {recalc && (
        <Alert
          theme="info"
          title={`接口重算分数 ${recalc.score}（${recalc.grade} 档）`}
          message={`较调整前 ${formatScoreDelta(recalc.delta)} 分 · 评分卡 ${recalc.version} · ${formatTime(recalc.recalculatedAt)} 重算`}
          data-testid="recalc-result"
        />
      )}

      <div className="scorecard-toolbar">
        <span className="ai-muted">六维等级决定总分；调整需填写原因并留痕</span>
        {!editing && (
          <Button tag="button" size="small" variant="outline" onClick={enterEditMode} data-testid="edit-grade">
            修改等级
          </Button>
        )}
      </div>

      {editing ? (
        <div className="grade-editor" data-testid="grade-editor">
          <Alert
            theme="warning"
            title="正在修改六维等级"
            message={`保存后由接口按权重重算分数；当前预览 ${previewScore} 分（${gradeFromScore(previewScore)} 档）。`}
          />
          <ul className="grade-editor__list">
            {card.dimensions.map((dimension) => (
              <li key={dimension.key} className="grade-editor__item">
                <div className="grade-editor__label">
                  <span>{dimension.name}</span>
                  <span className="ai-muted">权重 {Math.round(dimension.weight * 100)}%</span>
                </div>
                <div className="grade-editor__controls">
                  <div className="grade-editor__select" data-testid={`level-select-${dimension.key}`}>
                    <Select
                      size="small"
                      value={draftLevels[dimension.key] ?? dimension.level}
                      options={LEVEL_OPTIONS}
                      aria-label={`${dimension.name}等级`}
                      onChange={(value) =>
                        setDraftLevels((prev) => ({ ...prev, [dimension.key]: Number(value) }))
                      }
                    />
                  </div>
                  <Input
                    size="small"
                    value={draftReasons[dimension.key] ?? ''}
                    placeholder="改动原因（必填）"
                    maxlength={120}
                    aria-label={`${dimension.name}调整原因`}
                    onChange={(value) =>
                      setDraftReasons((prev) => ({ ...prev, [dimension.key]: String(value) }))
                    }
                    data-testid={`reason-${dimension.key}`}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="ai-muted grade-editor__hint">每个改动的维度都要填写自己的原因；原因会随该维一起写入评分审计日志。</p>
          {saveError && <Alert theme="error" title="保存失败" message={saveError} />}
          <div className="grade-editor__actions">
            <Button tag="button" size="small" onClick={cancelEdit} data-testid="cancel-grade">
              取消
            </Button>
            <Button tag="button"
              size="small"
              theme="primary"
              disabled={!canSave}
              loading={saving}
              onClick={saveEdits}
              data-testid="save-grade"
            >
              保存并重算
            </Button>
          </div>
          <p className="ai-muted" data-testid="reason-required-hint">
            未改动维度，或任一改动维度未填原因时，「保存并重算」保持不可点。
          </p>
        </div>
      ) : (
        <ul className="dimension-list" data-testid="dimension-list">
          {card.dimensions.map((dimension) => (
            <li key={dimension.key} className="dimension" data-testid={`dim-${dimension.key}`}>
              <div className="dimension__head">
                <span className="dimension__name">{dimension.name}</span>
                <span className="dimension__weight">权重 {Math.round(dimension.weight * 100)}%</span>
                <Tooltip content={`${dimension.evidence}（来源：${dimension.evidenceSources.join('、')}）`} placement="left">
                  <Tag size="small" variant="outline">
                    L{dimension.level}
                  </Tag>
                </Tooltip>
              </div>
              <div className="dimension__bar" role="img" aria-label={`${dimension.name} 等级 ${dimension.level}/5`}>
                {[1, 2, 3, 4, 5].map((segment) => (
                  <span
                    key={segment}
                    className={segment <= dimension.level ? 'dimension__seg dimension__seg--on' : 'dimension__seg'}
                  />
                ))}
              </div>
              <div className="dimension__evidence" data-testid={`evidence-${dimension.key}`}>
                <p className="dimension__quote">{dimension.evidence}</p>
                <p className="dimension__sources">来源：{dimension.evidenceSources.join(' · ')}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="missing-info" data-testid="missing-info">
        <div className="missing-info__head">
          <h4>待补充信息（{card.missingInfo.length}）</h4>
          <Button tag="button"
            size="small"
            variant="text"
            disabled={taskBusy || card.missingInfo.every((item) => converted.includes(item.key))}
            onClick={() => convertToTasks(card.missingInfo.map((item) => item.key))}
            data-testid="task-all"
          >
            全部转待办
          </Button>
        </div>
        <ul>
          {card.missingInfo.map((item) => {
            const done = converted.includes(item.key);
            return (
              <li key={item.key} className="missing-info__item">
                <span className="missing-info__label">{item.label}</span>
                <span className="ai-muted">{item.hint}</span>
                {done ? (
                  <Tag size="small" theme="success" variant="light">
                    已建待办
                  </Tag>
                ) : (
                  <Button tag="button"
                    size="small"
                    variant="text"
                    disabled={taskBusy}
                    onClick={() => convertToTasks([item.key])}
                    data-testid={`task-${item.key}`}
                  >
                    转待办
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        {taskMessage && (
          <p className="missing-info__result" data-testid="task-result">
            {taskMessage}
          </p>
        )}
      </div>

      <div className="risk-flags" data-testid="risk-flags">
        <h4>风险提示</h4>
        <div className="risk-flags__tags">
          {card.riskFlags.map((flag) => (
            <Tag key={flag.key} theme={RISK_THEME[flag.level]} variant="light" size="small">
              {flag.label}
            </Tag>
          ))}
        </div>
      </div>
    </section>
  );
}
