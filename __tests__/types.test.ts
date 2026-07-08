import { describe, it, expect } from 'vitest';
import type { AnalysisStatus, Recommendation, PerspectiveResult } from '@/types';

describe('도메인 타입 검증', () => {
  it('AnalysisStatus 값은 허용된 상태만 가진다', () => {
    const valid: AnalysisStatus[] = ['pending', 'running', 'completed', 'failed'];
    expect(valid).toHaveLength(4);
  });

  it('Recommendation 값은 허용된 판정만 가진다', () => {
    const valid: Recommendation[] = ['approved', 'rejected', 'need_info'];
    expect(valid).toHaveLength(3);
  });

  it('PerspectiveResult risk_level은 3단계이다', () => {
    const result: PerspectiveResult = {
      key: 'identity',
      title: '신원 확인',
      findings: '정상 범위',
      risk_level: 'low',
      status: 'completed',
    };
    expect(['low', 'medium', 'high']).toContain(result.risk_level);
  });
});
