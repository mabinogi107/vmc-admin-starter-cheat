import { getDB } from '@/lib/db';
import { NextResponse } from 'next/server';
import type { DashboardData, RecentItem } from '@/types';

export async function GET() {
  const db = getDB();

  const pending_decision = (
    db.prepare("SELECT COUNT(*) as cnt FROM analyses WHERE status = 'completed' AND final_decision IS NULL").get() as { cnt: number }
  ).cnt;

  const high_risk = (
    db.prepare("SELECT COUNT(*) as cnt FROM analyses WHERE risk_grade = 'high' OR recommendation = 'rejected'").get() as { cnt: number }
  ).cnt;

  const throughput_today = (
    db.prepare("SELECT COUNT(*) as cnt FROM analyses WHERE status = 'completed' AND date(created_at) = date('now', 'localtime')").get() as { cnt: number }
  ).cnt;

  const throughput_week = (
    db.prepare("SELECT COUNT(*) as cnt FROM analyses WHERE status = 'completed' AND created_at >= datetime('now', 'localtime', '-7 days')").get() as { cnt: number }
  ).cnt;

  const dist = db.prepare(`
    SELECT
      SUM(CASE WHEN recommendation = 'approved' THEN 1 ELSE 0 END) as approved,
      SUM(CASE WHEN recommendation = 'rejected' THEN 1 ELSE 0 END) as rejected,
      SUM(CASE WHEN recommendation = 'need_info' THEN 1 ELSE 0 END) as need_info,
      COUNT(CASE WHEN recommendation IS NOT NULL THEN 1 END) as total
    FROM analyses WHERE status = 'completed'
  `).get() as { approved: number; rejected: number; need_info: number; total: number };

  const recent = db.prepare(`
    SELECT a.id, a.status, a.risk_grade, a.recommendation, a.final_decision, a.created_at,
           m.name as merchant_name, m.category as merchant_category
    FROM analyses a JOIN merchants m ON m.id = a.merchant_id
    ORDER BY a.created_at DESC LIMIT 10
  `).all() as RecentItem[];

  const data: DashboardData = {
    pending_decision,
    high_risk,
    throughput: {
      today: throughput_today,
      this_week: throughput_week,
    },
    recommendation_dist: {
      approved: dist.approved ?? 0,
      rejected: dist.rejected ?? 0,
      need_info: dist.need_info ?? 0,
      total: dist.total ?? 0,
    },
    recent,
  };

  return NextResponse.json(data);
}
