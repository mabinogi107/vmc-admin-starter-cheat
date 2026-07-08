'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';

const SLOTS = [
  { key: 'identity', defaultTitle: '신원 확인' },
  { key: 'industry', defaultTitle: '업종 위험도' },
  { key: 'reputation', defaultTitle: '평판/부정이력' },
  { key: 'documents', defaultTitle: '제출서류 정합성' },
  { key: 'judgment', defaultTitle: '종합판정' },
];

const DEFAULT_CONTENTS: Record<string, string> = {
  identity: '사업자등록번호, 대표자명, 법인 설립 이력 등 신원 정보의 유효성과 일관성을 확인하라. 허위 정보나 이상 징후가 있는지 판단하라.',
  industry: '해당 업종의 일반적인 위험도를 평가하라. 도박, 성인, 대부업, 가상자산 등 고위험 업종 여부를 반드시 확인하라.',
  reputation: '상호명과 사업자 정보를 기반으로 온라인 평판, 민원, 뉴스, 부정적 이력 등을 조사하라.',
  documents: '제출된 서류 내용과 입력한 가맹점 정보가 일치하는지 검토하라. 불일치나 누락이 있는지 확인하라.',
  judgment: '4개 관점의 분석 결과를 종합하여 서술 보고서를 작성하라.',
};

export default function GuidelinesPage() {
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [updatedAt, setUpdatedAt] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/guidelines')
      .then((r) => r.json())
      .then((rows: { key: string; title: string; content: string; updated_at: string }[]) => {
        const titleMap: Record<string, string> = {};
        const contentMap: Record<string, string> = {};
        const updatedAtMap: Record<string, string> = {};
        rows.forEach((r) => {
          titleMap[r.key] = r.title;
          contentMap[r.key] = r.content;
          updatedAtMap[r.key] = r.updated_at;
        });
        setTitles(titleMap);
        setValues(contentMap);
        setUpdatedAt(updatedAtMap);
      });
  }, []);

  const save = async (key: string, defaultTitle: string) => {
    const title = (titles[key] ?? defaultTitle).trim();
    const content = (values[key] ?? DEFAULT_CONTENTS[key] ?? '').trim();

    if (!title || !content) {
      setErrors((e) => ({ ...e, [key]: 'title과 content는 필수입니다.' }));
      return;
    }

    setErrors((e) => ({ ...e, [key]: '' }));
    setSaving((s) => ({ ...s, [key]: true }));
    const res = await fetch(`/api/guidelines/${key}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content }),
    });
    setSaving((s) => ({ ...s, [key]: false }));

    if (res.ok) {
      const row: { updated_at: string } = await res.json();
      setUpdatedAt((u) => ({ ...u, [key]: row.updated_at }));
      setSaved((s) => ({ ...s, [key]: true }));
      setTimeout(() => setSaved((s) => ({ ...s, [key]: false })), 2000);
    } else {
      setErrors((e) => ({ ...e, [key]: '저장 실패. 다시 시도해주세요.' }));
    }
  };

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-[#0a0a0a]">세부 지침 관리</h1>
        <p className="text-xs text-[#999] mt-1">
          각 분석 관점의 지침을 수정합니다. 저장 후 새 분석부터 적용됩니다.
        </p>
      </div>

      <div className="space-y-4">
        {SLOTS.map(({ key, defaultTitle }) => (
          <div key={key} className="bg-white border border-[#e5e5e5] rounded-lg p-5">
            <div className="flex items-center justify-between mb-2">
              <input
                type="text"
                value={titles[key] ?? defaultTitle}
                onChange={(e) => setTitles((t) => ({ ...t, [key]: e.target.value }))}
                className="border border-[#e5e5e5] rounded-md px-3 py-1.5 text-sm font-medium text-[#0a0a0a] focus:outline-none focus:border-[#0a0a0a] bg-white"
              />
              <span className="text-xs font-mono text-[#ccc]">{key}</span>
            </div>
            <textarea
              rows={4}
              value={values[key] ?? DEFAULT_CONTENTS[key]}
              onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
              className="w-full border border-[#e5e5e5] rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#0a0a0a] bg-white resize-none transition-colors"
            />
            {errors[key] && (
              <p className="text-xs text-red-500 mt-1">{errors[key]}</p>
            )}
            <div className="flex items-center justify-between mt-3">
              {updatedAt[key] ? (
                <span className="text-xs text-[#999]">마지막 저장: {updatedAt[key]}</span>
              ) : (
                <span />
              )}
              <Button onClick={() => save(key, defaultTitle)} disabled={saving[key]}>
                {saved[key] ? '저장됨 ✓' : saving[key] ? '저장 중...' : '저장'}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
