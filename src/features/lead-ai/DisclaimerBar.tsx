export const DISCLAIMER_TEXT = 'AI 生成内容，确认后才生效，不会自动对外发送';

interface DisclaimerBarProps {
  /** 侧栏折叠时只保留图标与读屏文本 */
  compact?: boolean;
}

export function DisclaimerBar({ compact = false }: DisclaimerBarProps) {
  return (
    <div
      className={compact ? 'ai-disclaimer ai-disclaimer--compact' : 'ai-disclaimer'}
      data-testid="ai-disclaimer"
      role="note"
      aria-label="AI 内容使用提示"
    >
      <span className="ai-disclaimer__icon" aria-hidden="true">
        !
      </span>
      <span className={compact ? 'ai-disclaimer__text sr-only' : 'ai-disclaimer__text'}>{DISCLAIMER_TEXT}</span>
    </div>
  );
}
