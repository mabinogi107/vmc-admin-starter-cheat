import { NextResponse } from 'next/server';
import { getDB } from '@/lib/db';
import type { Recommendation } from '@/types';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDB();
  const row = db.prepare(`
    SELECT a.*, m.name as merchant_name, m.business_number,
           m.category as merchant_category, m.address, m.submitted_docs,
           m.representative, m.id as merchant_id
    FROM analyses a
    JOIN merchants m ON m.id = a.merchant_id
    WHERE a.id = ?
  `).get(parseInt(id));
  if (!row) return new Response('Not found', { status: 404 });
  return NextResponse.json(row);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { final_decision, decision_memo } = body;

  const validDecisions: Recommendation[] = ['approved', 'rejected', 'need_info'];
  if (!final_decision || !validDecisions.includes(final_decision as Recommendation)) {
    return NextResponse.json({ error: 'final_decision은 approved, rejected, need_info 중 하나여야 합니다.' }, { status: 400 });
  }

  const db = getDB();

  const settingRow = db.prepare("SELECT value FROM settings WHERE key = 'reviewer_name'").get() as { value: string } | undefined;
  const decided_by = settingRow?.value ?? '심사자';

  db.prepare(`
    UPDATE analyses
    SET final_decision = ?, decision_memo = ?, decided_by = ?, decided_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(final_decision, decision_memo ?? null, decided_by, parseInt(id));

  const row = db.prepare(`
    SELECT a.*, m.name as merchant_name, m.business_number,
           m.category as merchant_category, m.address, m.submitted_docs,
           m.representative, m.id as merchant_id
    FROM analyses a
    JOIN merchants m ON m.id = a.merchant_id
    WHERE a.id = ?
  `).get(parseInt(id));

  if (!row) return new Response('Not found', { status: 404 });
  return NextResponse.json(row);
}
