import globalCss from '../styles/global.css?raw';
import sidebarCss from '../features/lead-ai/lead-ai.css?raw';
import { describe, expect, it } from 'vitest';

describe('CSS 视觉契约：低置信黄色底与 400px 侧栏', () => {
  it('低置信黄色底由 --warning-soft: #fff8e8 提供', () => {
    expect(globalCss).toMatch(/--warning-soft:\s*#fff8e8\s*;/i);
    const block = sidebarCss.match(/\.enrich-row--low\s*\{[^}]*\}/);
    expect(block, '.enrich-row--low 规则必须存在').not.toBeNull();
    expect(block && block[0]).toMatch(/background:\s*var\(--warning-soft\)/);
  });

  it('侧栏宽度由 --panel-width: 400px 提供', () => {
    expect(globalCss).toMatch(/--panel-width:\s*400px\s*;/i);
    const block = sidebarCss.match(/\.ai-sidebar\s*\{[^}]*\}/);
    expect(block, '.ai-sidebar 规则必须存在').not.toBeNull();
    expect(block && block[0]).toMatch(/width:\s*var\(--panel-width\)/);
  });
});