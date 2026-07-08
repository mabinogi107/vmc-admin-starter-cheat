import { NextResponse } from 'next/server';
import { getDB } from '@/lib/db';

export async function GET() {
  const db = getDB();
  const merchants = db.prepare(
    'SELECT id, name, business_number, category, representative FROM merchants ORDER BY created_at DESC'
  ).all();
  return NextResponse.json(merchants);
}

export async function POST(req: Request) {
  const body = await req.json();
  const db = getDB();

  if (body.merchant_id) {
    const analysis = db.prepare(
      "INSERT INTO analyses (merchant_id, status) VALUES (?, 'pending')"
    ).run(body.merchant_id);
    return NextResponse.json({ analysisId: analysis.lastInsertRowid });
  }

  const { name, business_number, category, representative, address, submitted_docs } = body;
  if (!name || !business_number || !category) {
    return NextResponse.json({ error: 'name, business_number, category는 필수입니다.' }, { status: 400 });
  }

  const merchant = db.prepare(
    'INSERT INTO merchants (name, business_number, representative, category, address, submitted_docs) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, business_number, representative || null, category, address || null, submitted_docs || null);

  const analysis = db.prepare(
    "INSERT INTO analyses (merchant_id, status) VALUES (?, 'pending')"
  ).run(merchant.lastInsertRowid);

  return NextResponse.json({ analysisId: analysis.lastInsertRowid });
}
