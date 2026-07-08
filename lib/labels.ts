import type { BadgeColor } from '@/components/ui/Badge';

export function riskLabel(r: string | null): string | null {
  if (r === 'low') return '저위험';
  if (r === 'medium') return '중위험';
  if (r === 'high') return '고위험';
  return null;
}

export function riskColor(r: string | null): BadgeColor {
  if (r === 'low') return 'green';
  if (r === 'medium') return 'yellow';
  if (r === 'high') return 'red';
  return 'gray';
}

export function recLabel(r: string | null): string | null {
  if (r === 'approved') return '승인';
  if (r === 'rejected') return '거절';
  if (r === 'need_info') return '추가정보';
  return null;
}

export function recColor(r: string | null): BadgeColor {
  if (r === 'approved') return 'green';
  if (r === 'rejected') return 'red';
  if (r === 'need_info') return 'yellow';
  return 'gray';
}

export function statusLabel(s: string): string {
  const map: Record<string, string> = { pending: '대기', running: '분석중', completed: '완료', failed: '실패' };
  return map[s] ?? s;
}
