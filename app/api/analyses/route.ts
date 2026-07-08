import { NextResponse } from 'next/server';
import { getDB } from '@/lib/db';

export async function GET() {
  const db = getDB();
  const rows = db.prepare(`
    SELECT a.id, a.status, a.risk_grade, a.recommendation, a.final_decision, a.created_at,
           m.name as merchant_name, m.category as merchant_category,
           m.id as merchant_id, m.business_number
    FROM analyses a
    JOIN merchants m ON m.id = a.merchant_id
    ORDER BY a.created_at DESC
  `).all();
  return NextResponse.json(rows);
}
