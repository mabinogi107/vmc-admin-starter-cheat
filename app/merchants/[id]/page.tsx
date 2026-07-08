import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDB } from '@/lib/db';
import { Badge } from '@/components/ui/Badge';
import { ReReviewButton } from './ReReviewButton';
import type { Merchant, Analysis } from '@/types';
import { riskLabel, riskColor, recLabel, recColor } from '@/lib/labels';

type HistoryItem = Pick<Analysis, 'id' | 'status' | 'risk_grade' | 'recommendation' | 'final_decision' | 'created_at'>;

export default async function MerchantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDB();
  const merchant = db.prepare('SELECT * FROM merchants WHERE id = ?').get(id) as Merchant | undefined;

  if (!merchant) notFound();

  const analyses = db.prepare(
    'SELECT id, status, risk_grade, recommendation, final_decision, created_at FROM analyses WHERE merchant_id = ? ORDER BY created_at ASC'
  ).all(id) as HistoryItem[];

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-2 text-xs text-[#999] mb-6">
        <Link href="/analyses" className="hover:text-[#555] transition-colors">분석 내역</Link>
        <span>/</span>
        <span className="text-[#555]">{merchant.name}</span>
      </div>

      <div className="bg-white border border-[#e5e5e5] rounded-lg p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <h1 className="text-lg font-semibold text-[#0a0a0a]">{merchant.name}</h1>
          <ReReviewButton merchantId={merchant.id} />
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-[#999] mb-0.5">사업자번호</dt>
            <dd className="font-mono text-[#333]">{merchant.business_number}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#999] mb-0.5">대표자명</dt>
            <dd className="text-[#333]">{merchant.representative ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#999] mb-0.5">업종</dt>
            <dd className="text-[#333]">{merchant.category}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#999] mb-0.5">주소</dt>
            <dd className="text-[#333]">{merchant.address ?? '—'}</dd>
          </div>
        </dl>
      </div>

      <div className="bg-white border border-[#e5e5e5] rounded-lg p-6">
        <h2 className="text-sm font-semibold text-[#0a0a0a] mb-4">분석 이력</h2>
        {analyses.length === 0 ? (
          <p className="text-sm text-[#999]">아직 분석 이력이 없습니다.</p>
        ) : (
          <ol className="relative border-l border-[#e5e5e5] ml-2 space-y-6">
            {analyses.map((a) => (
              <li key={a.id} className="ml-4">
                <span className="absolute -left-1.5 mt-1.5 w-3 h-3 rounded-full bg-[#e5e5e5] border border-white" />
                <Link href={`/analyses/${a.id}`} className="group block">
                  <p className="text-xs text-[#999] font-mono mb-1.5">{a.created_at}</p>
                  <div className="flex flex-wrap gap-2">
                    {a.risk_grade && (
                      <Badge color={riskColor(a.risk_grade)}>{riskLabel(a.risk_grade)}</Badge>
                    )}
                    {a.recommendation && (
                      <Badge color={recColor(a.recommendation)}>{recLabel(a.recommendation)}</Badge>
                    )}
                    {a.final_decision ? (
                      <Badge color={recColor(a.final_decision)}>{recLabel(a.final_decision)}</Badge>
                    ) : (
                      <Badge color="gray">미결정</Badge>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
