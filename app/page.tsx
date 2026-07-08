'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { DashboardData, RecentItem } from '@/types';
import { riskLabel, riskColor, recLabel, recColor } from '@/lib/labels';

function decisionLabel(d: string | null) {
  if (d === 'approved') return '최종승인';
  if (d === 'rejected') return '최종거절';
  if (d === 'need_info') return '추가정보';
  return null;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) {
    return (
      <div className="max-w-5xl">
        <h1 className="text-xl font-semibold text-[#0a0a0a] mb-6">대시보드</h1>
        <div className="text-sm text-[#999]">로딩 중...</div>
      </div>
    );
  }

  const { pending_decision, high_risk, throughput, recommendation_dist, recent } = data;
  const { approved, rejected, need_info, total } = recommendation_dist;

  return (
    <div className="max-w-5xl">
      <h1 className="text-xl font-semibold text-[#0a0a0a] mb-6">대시보드</h1>

      <div className="grid grid-cols-4 gap-3 mb-6">
        <Link href="/analyses?undecided=1">
          <Card className="border-amber-200 hover:border-amber-400 transition-colors cursor-pointer">
            <div className="text-xs text-amber-600 mb-1 font-medium">미결정 대기</div>
            <div className="text-3xl font-semibold text-amber-700">{pending_decision}</div>
            <div className="text-xs text-[#aaa] mt-1">완료 후 결정 미입력</div>
          </Card>
        </Link>

        <Link href="/analyses?risk_grade=high">
          <Card className="border-red-200 hover:border-red-400 transition-colors cursor-pointer">
            <div className="text-xs text-red-600 mb-1 font-medium">고위험/거절권고</div>
            <div className="text-3xl font-semibold text-red-700">{high_risk}</div>
            <div className="text-xs text-[#aaa] mt-1">주의 필요 건수</div>
          </Card>
        </Link>

        <Card>
          <div className="text-xs text-[#999] mb-1 font-medium">기간별 처리량</div>
          <div className="space-y-1 mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-[#0a0a0a]">{throughput.today}</span>
              <span className="text-xs text-[#999]">건 · 오늘</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-[#0a0a0a]">{throughput.this_week}</span>
              <span className="text-xs text-[#999]">건 · 이번 주</span>
            </div>
          </div>
        </Card>

        <Card>
          <div className="text-xs text-[#999] mb-2 font-medium">권고 분포</div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-green-700">승인</span>
              <span className="text-[#0a0a0a] font-medium">{approved}</span>
            </div>
            <div className="w-full bg-gray-100 rounded h-1.5">
              <div
                className="bg-green-500 h-1.5 rounded"
                style={{ width: `${total > 0 ? ((approved / total) * 100).toFixed(0) : 0}%` }}
              />
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-red-700">거절</span>
              <span className="text-[#0a0a0a] font-medium">{rejected}</span>
            </div>
            <div className="w-full bg-gray-100 rounded h-1.5">
              <div
                className="bg-red-500 h-1.5 rounded"
                style={{ width: `${total > 0 ? ((rejected / total) * 100).toFixed(0) : 0}%` }}
              />
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-yellow-700">추가정보</span>
              <span className="text-[#0a0a0a] font-medium">{need_info}</span>
            </div>
            <div className="w-full bg-gray-100 rounded h-1.5">
              <div
                className="bg-yellow-500 h-1.5 rounded"
                style={{ width: `${total > 0 ? ((need_info / total) * 100).toFixed(0) : 0}%` }}
              />
            </div>
          </div>
        </Card>
      </div>

      <div className="bg-white border border-[#e5e5e5] rounded-lg">
        <div className="px-5 py-4 border-b border-[#f0f0f0]">
          <h2 className="text-sm font-medium text-[#0a0a0a]">최근 분석</h2>
        </div>
        {recent.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#999]">
            분석 내역이 없습니다.{' '}
            <Link href="/analyses/new" className="underline text-[#0a0a0a]">
              신규 분석을 시작하세요.
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#f0f0f0]">
            {recent.map((r: RecentItem) => (
              <Link
                key={r.id}
                href={`/analyses/${r.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-[#fafafa] transition-colors"
              >
                <div>
                  <div className="text-sm font-medium text-[#0a0a0a]">{r.merchant_name}</div>
                  <div className="text-xs text-[#999] mt-0.5">
                    {r.merchant_category} · {r.created_at}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {riskLabel(r.risk_grade) && (
                    <Badge color={riskColor(r.risk_grade)}>{riskLabel(r.risk_grade)}</Badge>
                  )}
                  {recLabel(r.recommendation) && (
                    <Badge color={recColor(r.recommendation)}>{recLabel(r.recommendation)}</Badge>
                  )}
                  {decisionLabel(r.final_decision) && (
                    <Badge color={recColor(r.final_decision)}>{decisionLabel(r.final_decision)}</Badge>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
