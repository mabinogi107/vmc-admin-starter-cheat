'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

export function ReReviewButton({ merchantId }: { merchantId: number }) {
  const router = useRouter();

  const handleClick = async () => {
    const res = await fetch('/api/merchants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant_id: merchantId }),
    });
    const { analysisId } = await res.json() as { analysisId: number };
    router.push(`/analyses/${analysisId}`);
  };

  return <Button onClick={handleClick}>+ 재심사</Button>;
}
