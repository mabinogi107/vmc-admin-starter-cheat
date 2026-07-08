'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { PerspectiveResult, AnalysisWithMerchant } from '@/types';
import { riskLabel, riskColor, recColor } from '@/lib/labels';

type RunningPerspective = {
  key: string;
  title: string;
  status: 'running' | 'completed' | 'failed';
  risk_level?: 'low' | 'medium' | 'high';
};

function recDetailLabel(r: string | null) {
  if (r === 'approved') return '승인 권고';
  if (r === 'rejected') return '거절 권고';
  if (r === 'need_info') return '추가정보 필요';
  return null;
}

function decisionLabel(d: string | null) {
  if (d === 'approved') return '승인';
  if (d === 'rejected') return '거절';
  if (d === 'need_info') return '추가정보필요';
  return null;
}

export default function AnalysisDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<AnalysisWithMerchant | null>(null);
  const [running, setRunning] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [runningPerspectives, setRunningPerspectives] = useState<RunningPerspective[]>([]);
  const [decision, setDecision] = useState<string>('approved');
  const [memo, setMemo] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    const res = await fetch(`/api/analyses/${id}`);
    if (res.ok) {
      const json = await res.json() as AnalysisWithMerchant;
      setData(json);
      if (json.final_decision) setDecision(json.final_decision);
      if (json.decision_memo) setMemo(json.decision_memo);
    }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const startAnalysis = async () => {
    setRunning(true);
    setRunningPerspectives([]);
    setSynthesizing(false);

    const res = await fetch(`/api/analyses/${id}/run`, { method: 'POST' });
    if (!res.ok || !res.body) {
      setRunning(false);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';

      for (const part of parts) {
        const lines = part.split('\n');
        const eventLine = lines.find((l) => l.startsWith('event:'));
        const dataLine = lines.find((l) => l.startsWith('data:'));
        if (!eventLine || !dataLine) continue;

        const event = eventLine.replace('event:', '').trim();
        const raw = dataLine.replace('data:', '').trim();

        if (event === 'perspective_start') {
          const payload = JSON.parse(raw) as { key: string; title: string };
          setRunningPerspectives((prev) => {
            const exists = prev.find((p) => p.key === payload.key);
            if (exists) return prev;
            return [...prev, { key: payload.key, title: payload.title, status: 'running' }];
          });
        } else if (event === 'perspective_done') {
          const payload = JSON.parse(raw) as { key: string; title: string; risk_level: 'low' | 'medium' | 'high'; status: 'completed' | 'failed' };
          setRunningPerspectives((prev) =>
            prev.map((p) =>
              p.key === payload.key
                ? { ...p, status: payload.status, risk_level: payload.risk_level }
                : p
            )
          );
        } else if (event === 'synthesis_start') {
          setSynthesizing(true);
        } else if (event === 'done') {
          setSynthesizing(false);
          setRunning(false);
          await fetchData();
          return;
        } else if (event === 'error') {
          setSynthesizing(false);
          setRunning(false);
          await fetchData();
          return;
        }
      }
    }

    setRunning(false);
    await fetchData();
  };

  const saveDecision = async () => {
    if (!data) return;
    setSaving(true);
    const res = await fetch(`/api/analyses/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ final_decision: decision, decision_memo: memo }),
    });
    if (res.ok) {
      const json = await res.json() as AnalysisWithMerchant;
      setData(json);
    }
    setSaving(false);
  };

  const reReview = async () => {
    if (!data) return;
    const res = await fetch('/api/merchants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant_id: data.merchant_id }),
    });
    const { analysisId } = await res.json() as { analysisId: number };
    router.push(`/analyses/${analysisId}`);
  };

  if (!data) {
    return <div className="text-sm text-[#999]">불러오는 중...</div>;
  }

  const perspectives: PerspectiveResult[] = data.perspectives ? JSON.parse(data.perspectives) as PerspectiveResult[] : [];
  const rLabel = recDetailLabel(data.recommendation);
  const dLabel = decisionLabel(data.final_decision);

  const isRunning = running || data.status === 'running';

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-2 mb-4 text-xs text-[#999]">
        <Link href="/analyses" className="hover:text-[#0a0a0a]">분석 내역</Link>
        <span>/</span>
        <span className="text-[#0a0a0a]">{data.merchant_name}</span>
      </div>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-[#0a0a0a]">{data.merchant_name}</h1>
          <div className="text-xs text-[#999] mt-1 font-mono">
            {data.business_number} · {data.merchant_category}
          </div>
          <Link href={`/merchants/${data.merchant_id}`} className="text-xs text-blue-600 hover:underline mt-1 inline-block">
            가맹점 이력 보기
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {data.risk_grade && (
            <Badge color={riskColor(data.risk_grade)} size="md">{riskLabel(data.risk_grade)}</Badge>
          )}
          {rLabel && (
            <Badge color={recColor(data.recommendation ?? null)} size="md">{rLabel}</Badge>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#e5e5e5] rounded-lg p-5 mb-4">
        <div className="text-xs font-medium text-[#999] uppercase tracking-wider mb-3">가맹점 정보</div>
        <div className="space-y-2">
          {data.representative && (
            <div className="flex gap-3 text-sm">
              <span className="text-[#999] w-20 shrink-0">대표자</span>
              <span className="text-[#333]">{data.representative}</span>
            </div>
          )}
          {data.address && (
            <div className="flex gap-3 text-sm">
              <span className="text-[#999] w-20 shrink-0">주소</span>
              <span className="text-[#333]">{data.address}</span>
            </div>
          )}
          {data.submitted_docs && (
            <div className="flex gap-3 text-sm">
              <span className="text-[#999] w-20 shrink-0 pt-0.5">제출 서류</span>
              <span className="text-[#333] whitespace-pre-wrap leading-relaxed">{data.submitted_docs}</span>
            </div>
          )}
          {!data.representative && !data.address && !data.submitted_docs && (
            <span className="text-sm text-[#999]">제출 정보 없음</span>
          )}
        </div>
      </div>

      {(data.status === 'pending' || data.status === 'failed') && !running && (
        <div className="bg-white border border-[#e5e5e5] rounded-lg p-8 text-center mb-4">
          {data.status === 'failed' && (
            <p className="text-xs text-red-500 mb-3">이전 분석이 실패했습니다.</p>
          )}
          <p className="text-sm text-[#555] mb-4">AI 에이전트가 신원·업종·웹 평판을 다각도로 분석합니다.</p>
          <Button onClick={startAnalysis} className="no-print">분석 시작</Button>
        </div>
      )}

      {isRunning && (
        <div className="bg-white border border-[#e5e5e5] rounded-lg p-5 mb-4">
          <div className="text-xs font-medium text-[#999] uppercase tracking-wider mb-3">분석 진행 중</div>
          {runningPerspectives.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 mb-4">
              {runningPerspectives.map((p) => (
                <div key={p.key} className="border border-[#e5e5e5] rounded-lg p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-[#0a0a0a]">{p.title}</span>
                    {p.status === 'running' && (
                      <span className="text-xs text-[#999]">분석 중<span className="animate-pulse">...</span></span>
                    )}
                    {p.status === 'completed' && p.risk_level && (
                      <Badge color={riskColor(p.risk_level)}>{riskLabel(p.risk_level)}</Badge>
                    )}
                    {p.status === 'failed' && (
                      <Badge color="gray">분석불가</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-[#555] mb-3">
              <div className="w-1.5 h-1.5 bg-[#999] rounded-full animate-pulse" />
              분석을 준비하는 중...
            </div>
          )}
          {synthesizing && (
            <div className="flex items-center gap-2 text-sm text-[#555]">
              <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
              종합 보고서 작성 중...
            </div>
          )}
          {data.status === 'running' && !running && (
            <p className="text-xs text-[#999] mt-2">분석이 진행 중입니다. 잠시 후 새로고침하세요.</p>
          )}
        </div>
      )}

      {data.status === 'completed' && perspectives.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {perspectives.map((p) => (
              <div key={p.key} className="bg-white border border-[#e5e5e5] rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#0a0a0a]">{p.title}</span>
                  {p.status === 'failed' ? (
                    <Badge color="gray">분석불가</Badge>
                  ) : (
                    <Badge color={riskColor(p.risk_level)}>{riskLabel(p.risk_level)}</Badge>
                  )}
                </div>
                <p className="text-xs text-[#555] leading-relaxed">
                  {p.status === 'failed' ? (p.findings || '분석에 실패했습니다.') : p.findings}
                </p>
              </div>
            ))}
          </div>

          {data.report && (
            <div className="bg-white border border-[#e5e5e5] rounded-lg p-5 mb-4">
              <div className="text-xs font-medium text-[#999] uppercase tracking-wider mb-3">종합 보고서</div>
              <p className="text-sm text-[#333] leading-relaxed whitespace-pre-wrap">{data.report}</p>
            </div>
          )}

          <div className="bg-white border border-[#e5e5e5] rounded-lg p-5 mb-4">
            <div className="text-xs font-medium text-[#999] uppercase tracking-wider mb-4">최종 결정</div>

            {rLabel && (
              <div className="flex items-center gap-3 mb-4">
                <span className="text-xs text-[#999] w-24 shrink-0">AI 권고</span>
                <Badge color={recColor(data.recommendation)} size="md">{rLabel}</Badge>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs text-[#999] block mb-1">결정</label>
                <select
                  value={decision}
                  onChange={(e) => setDecision(e.target.value)}
                  className="w-full border border-[#e5e5e5] rounded-md px-3 py-2 text-sm text-[#333] bg-white focus:outline-none focus:ring-1 focus:ring-[#0a0a0a]"
                >
                  <option value="approved">승인</option>
                  <option value="rejected">거절</option>
                  <option value="need_info">추가정보필요</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-[#999] block mb-1">메모</label>
                <textarea
                  rows={3}
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="결정 사유를 입력하세요"
                  className="w-full border border-[#e5e5e5] rounded-md px-3 py-2 text-sm text-[#333] bg-white focus:outline-none focus:ring-1 focus:ring-[#0a0a0a] resize-none"
                />
              </div>
              <Button onClick={saveDecision} disabled={saving} className="no-print">
                {saving ? '저장 중...' : '결정 저장'}
              </Button>
            </div>

            {data.final_decision && (
              <div className="mt-4 pt-4 border-t border-[#e5e5e5] flex items-center gap-4 text-xs text-[#999]">
                <span>
                  결정: <span className="font-medium text-[#333]">{dLabel}</span>
                </span>
                {data.decided_by && (
                  <span>
                    결정자: <span className="font-medium text-[#333]">{data.decided_by}</span>
                  </span>
                )}
                {data.decided_at && (
                  <span>
                    결정일: <span className="font-medium text-[#333]">{data.decided_at}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <div className="flex items-center gap-3 no-print">
        {data.status === 'completed' && (
          <Button onClick={reReview} variant="secondary">재심사</Button>
        )}
        {data.status === 'failed' && !running && (
          <Button onClick={startAnalysis}>재실행</Button>
        )}
        <Button onClick={() => window.print()} variant="secondary">인쇄 / PDF</Button>
      </div>
    </div>
  );
}
