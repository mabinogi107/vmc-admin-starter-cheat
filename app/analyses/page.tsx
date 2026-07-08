'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import type { AnalysisListRow } from '@/types';
import { riskLabel, riskColor, recLabel, recColor, statusLabel } from '@/lib/labels';

function AnalysesContent() {
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<AnalysisListRow[]>([]);
  const [filter, setFilter] = useState({
    risk_grade: searchParams.get('risk_grade') ?? '',
    recommendation: searchParams.get('recommendation') ?? '',
    status: searchParams.get('status') ?? '',
    undecided: searchParams.get('undecided') === '1',
  });

  useEffect(() => {
    fetch('/api/analyses')
      .then((r) => r.json())
      .then(setRows);
  }, []);

  const filtered = rows.filter((r) => {
    if (filter.risk_grade && r.risk_grade !== filter.risk_grade) return false;
    if (filter.recommendation && r.recommendation !== filter.recommendation) return false;
    if (filter.status && r.status !== filter.status) return false;
    if (filter.undecided && !(r.status === 'completed' && !r.final_decision)) return false;
    return true;
  });

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-[#0a0a0a]">분석 내역</h1>
        <Link
          href="/analyses/new"
          className="text-xs font-medium bg-[#0a0a0a] text-white px-3 py-1.5 rounded-md hover:bg-[#333] transition-colors"
        >
          + 신규 분석
        </Link>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <select
          className="text-xs border border-[#e5e5e5] rounded-md px-2.5 py-1.5 bg-white text-[#555] focus:outline-none"
          value={filter.risk_grade}
          onChange={(e) => setFilter((f) => ({ ...f, risk_grade: e.target.value }))}
        >
          <option value="">위험등급 전체</option>
          <option value="low">저위험</option>
          <option value="medium">중위험</option>
          <option value="high">고위험</option>
        </select>

        <select
          className="text-xs border border-[#e5e5e5] rounded-md px-2.5 py-1.5 bg-white text-[#555] focus:outline-none"
          value={filter.recommendation}
          onChange={(e) => setFilter((f) => ({ ...f, recommendation: e.target.value }))}
        >
          <option value="">권고 전체</option>
          <option value="approved">승인</option>
          <option value="rejected">거절</option>
          <option value="need_info">추가정보</option>
        </select>

        <select
          className="text-xs border border-[#e5e5e5] rounded-md px-2.5 py-1.5 bg-white text-[#555] focus:outline-none"
          value={filter.status}
          onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">상태 전체</option>
          <option value="pending">대기</option>
          <option value="running">실행중</option>
          <option value="completed">완료</option>
          <option value="failed">실패</option>
        </select>

        <label className="flex items-center gap-1.5 text-xs text-[#555] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filter.undecided}
            onChange={(e) => setFilter((f) => ({ ...f, undecided: e.target.checked }))}
            className="rounded"
          />
          미결정만 보기
        </label>
      </div>

      <div className="bg-white border border-[#e5e5e5] rounded-lg">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#999]">
            분석 내역이 없습니다.
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#f0f0f0]">
                <th className="text-left text-xs font-medium text-[#999] px-5 py-3">상호명</th>
                <th className="text-left text-xs font-medium text-[#999] px-5 py-3">업종</th>
                <th className="text-left text-xs font-medium text-[#999] px-5 py-3">종합등급</th>
                <th className="text-left text-xs font-medium text-[#999] px-5 py-3">AI 권고</th>
                <th className="text-left text-xs font-medium text-[#999] px-5 py-3">최종결정</th>
                <th className="text-left text-xs font-medium text-[#999] px-5 py-3">상태</th>
                <th className="text-left text-xs font-medium text-[#999] px-5 py-3">등록일시</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f0]">
              {filtered.map((r) => {
                const undecided = r.status === 'completed' && !r.final_decision;
                return (
                  <tr
                    key={r.id}
                    className={`hover:bg-[#fafafa] transition-colors${undecided ? ' border-l-2 border-l-amber-400 bg-amber-50/40' : ''}`}
                  >
                    <td className="px-5 py-3.5">
                      <Link href={`/analyses/${r.id}`} className="text-sm font-medium text-[#0a0a0a] hover:underline">
                        {r.merchant_name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-[#555]">{r.merchant_category}</td>
                    <td className="px-5 py-3.5">
                      {r.risk_grade ? (
                        <Badge color={riskColor(r.risk_grade)}>{riskLabel(r.risk_grade)}</Badge>
                      ) : (
                        <span className="text-xs text-[#ccc]">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {r.recommendation ? (
                        <Badge color={recColor(r.recommendation)}>{recLabel(r.recommendation)}</Badge>
                      ) : (
                        <span className="text-xs text-[#ccc]">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {r.final_decision ? (
                        <Badge color={recColor(r.final_decision)}>{recLabel(r.final_decision)}</Badge>
                      ) : (
                        <Badge color="gray">미결정</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#777]">{statusLabel(r.status)}</td>
                    <td className="px-5 py-3.5 text-xs text-[#999] font-mono">{r.created_at}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default function AnalysesPage() {
  return (
    <Suspense>
      <AnalysesContent />
    </Suspense>
  );
}
