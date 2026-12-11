import { Tag } from 'tdesign-react';
import { GRADE_META } from './grade';
import type { Grade } from './types';

interface GradeBadgeProps {
  grade: Grade;
  showLabel?: boolean;
}

export function GradeBadge({ grade, showLabel = true }: GradeBadgeProps) {
  const meta = GRADE_META[grade];
  return (
    <Tag
      className={`grade-badge grade-badge--${grade}`}
      theme={meta.theme}
      variant="dark"
      size="medium"
      data-testid="grade-badge"
      data-grade={grade}
      aria-label={`分档 ${grade}`}
      style={{ backgroundColor: meta.color, borderColor: meta.color }}
    >
      {showLabel ? `${meta.label} · ${meta.description.split('，')[0]}` : meta.label}
    </Tag>
  );
}
