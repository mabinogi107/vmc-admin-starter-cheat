'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import type { Merchant } from '@/types';

type Tab = 'new' | 'existing';

type MerchantListItem = Pick<Merchant, 'id' | 'name' | 'business_number' | 'category' | 'representative'>;

export default function NewAnalysisPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('new');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    business_number: '',
    representative: '',
    category: '',
    address: '',
    submitted_docs: '',
  });
  const [bnWarning, setBnWarning] = useState(false);

  const [merchants, setMerchants] = useState<MerchantListItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loadingMerchants, setLoadingMerchants] = useState(false);

  useEffect(() => {
    if (tab !== 'existing') return;
    setLoadingMerchants(true);
    fetch('/api/merchants')
      .then((r) => r.json())
      .then((data: MerchantListItem[]) => setMerchants(data))
      .finally(() => setLoadingMerchants(false));
  }, [tab]);

  const makeChangeHandler = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    if (k === 'business_number') {
      setBnWarning(!/^[0-9]{3}-[0-9]{2}-[0-9]{5}$/.test(value) && value.length > 0);
    }
  };

  const handleNewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch('/api/merchants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const { analysisId } = await res.json();
    router.push(`/analyses/${analysisId}`);
  };

  const handleExistingSubmit = async () => {
    if (selectedId === null) return;
    setLoading(true);
    const res = await fetch('/api/merchants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant_id: selectedId }),
    });
    const { analysisId } = await res.json();
    router.push(`/analyses/${analysisId}`);
  };

  const inputClass = 'w-full border border-[#e5e5e5] rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#0a0a0a] bg-white transition-colors';
  const labelClass = 'block text-xs font-medium text-[#555] mb-1.5';

  const tabBase = 'px-4 py-2 text-sm font-medium transition-colors';
  const tabActive = 'border-b-2 border-[#0a0a0a] text-[#0a0a0a]';
  const tabInactive = 'text-[#888] hover:text-[#333]';

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold text-[#0a0a0a] mb-6">새 분석 등록</h1>

      <div className="flex border-b border-[#e5e5e5] mb-6">
        <button
          type="button"
          className={`${tabBase} ${tab === 'new' ? tabActive : tabInactive}`}
          onClick={() => setTab('new')}
        >
          신규 가맹점
        </button>
        <button
          type="button"
          className={`${tabBase} ${tab === 'existing' ? tabActive : tabInactive}`}
          onClick={() => setTab('existing')}
        >
          기존 가맹점 선택
        </button>
      </div>

      {tab === 'new' && (
        <form onSubmit={handleNewSubmit} className="bg-white border border-[#e5e5e5] rounded-lg p-6 space-y-5">
          <div>
            <label className={labelClass}>상호명 *</label>
            <input
              value={form.name}
              onChange={makeChangeHandler('name')}
              required
              placeholder="예) 주식회사 한국결제"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>사업자등록번호 *</label>
            <input
              value={form.business_number}
              onChange={makeChangeHandler('business_number')}
              required
              placeholder="예) 123-45-67890"
              className={`${inputClass} font-mono`}
            />
            {bnWarning && (
              <p className="mt-1 text-xs text-amber-600">형식이 올바르지 않습니다. 예) 123-45-67890</p>
            )}
          </div>
          <div>
            <label className={labelClass}>대표자명</label>
            <input
              value={form.representative}
              onChange={makeChangeHandler('representative')}
              placeholder="예) 홍길동"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>업종 *</label>
            <input
              value={form.category}
              onChange={makeChangeHandler('category')}
              required
              placeholder="예) 전자상거래, 음식점업, 소프트웨어 개발"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>사업장 주소</label>
            <input
              value={form.address}
              onChange={makeChangeHandler('address')}
              placeholder="예) 서울특별시 강남구 테헤란로 152"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>제출 서류 및 정보</label>
            <textarea
              value={form.submitted_docs}
              onChange={makeChangeHandler('submitted_docs')}
              rows={6}
              placeholder="제출된 서류 내용, 가맹점 측 설명, 기타 참고 정보를 자유롭게 입력하세요."
              className={`${inputClass} resize-none`}
            />
          </div>
          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={loading}>
              {loading ? '등록 중...' : '분석 등록'}
            </Button>
          </div>
        </form>
      )}

      {tab === 'existing' && (
        <div className="bg-white border border-[#e5e5e5] rounded-lg p-6">
          {loadingMerchants ? (
            <p className="text-sm text-[#888]">불러오는 중...</p>
          ) : merchants.length === 0 ? (
            <p className="text-sm text-[#888]">등록된 가맹점이 없습니다. 신규 가맹점 탭에서 추가하세요.</p>
          ) : (
            <div className="space-y-2">
              {merchants.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`w-full text-left px-4 py-3 rounded-md border transition-colors ${
                    selectedId === m.id
                      ? 'border-[#0a0a0a] bg-[#f5f5f5]'
                      : 'border-[#e5e5e5] hover:border-[#ccc] hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#0a0a0a]">{m.name}</span>
                    <span className="text-xs text-[#888]">{m.category}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs font-mono text-[#555]">{m.business_number}</span>
                    {m.representative && (
                      <span className="text-xs text-[#888]">{m.representative}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
          {merchants.length > 0 && (
            <div className="flex justify-end mt-5">
              <Button onClick={handleExistingSubmit} disabled={selectedId === null || loading}>
                {loading ? '처리 중...' : '이 가맹점으로 새 분석 시작'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
