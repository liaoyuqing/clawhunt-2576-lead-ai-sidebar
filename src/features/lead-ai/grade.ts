import type { Grade } from './types';

export interface GradeMeta {
  grade: Grade;
  label: string;
  theme: 'success' | 'primary' | 'warning' | 'default';
  color: string;
  description: string;
}

export const GRADE_META: Record<Grade, GradeMeta> = {
  A: { grade: 'A', label: 'A 档', theme: 'success', color: '#2ba471', description: '高意向，建议 48 小时内跟进' },
  B: { grade: 'B', label: 'B 档', theme: 'primary', color: '#0052d9', description: '中高意向，建议本周跟进' },
  C: { grade: 'C', label: 'C 档', theme: 'warning', color: '#e37318', description: '需培育，补充关键信息后再评估' },
  D: { grade: 'D', label: 'D 档', theme: 'default', color: '#8b8b8b', description: '低意向，转入长期培育池' },
};

/** 分档阈值：A >= 85，B >= 70，C >= 55，D < 55 */
export function gradeFromScore(score: number): Grade {
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  return 'D';
}

/** 六维等级换算为 0-100 分（等级 1-5 线性映射，按权重加权） */
export function weightedScore(dimensions: { weight: number; level: number }[]): number {
  const totalWeight = dimensions.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return 0;
  const raw = dimensions.reduce((sum, item) => sum + item.level * item.weight, 0) / (totalWeight * 5);
  return Math.round(raw * 100);
}

export const LEVEL_LABEL: Record<number, string> = {
  1: 'L1 很弱',
  2: 'L2 偏弱',
  3: 'L3 一般',
  4: 'L4 较强',
  5: 'L5 很强',
};
