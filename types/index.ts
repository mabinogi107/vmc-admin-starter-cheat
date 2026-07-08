export type AnalysisStatus = 'pending' | 'running' | 'completed' | 'failed';
export type RiskLevel = 'low' | 'medium' | 'high';
export type Recommendation = 'approved' | 'rejected' | 'need_info';
export type PerspectiveKey = 'identity' | 'industry' | 'reputation' | 'documents';
export type PerspectiveStatus = 'completed' | 'failed';

export type Merchant = {
  id: number; name: string; business_number: string;
  representative: string | null; category: string;
  address: string | null; submitted_docs: string | null; created_at: string;
};

export type PerspectiveResult = {
  key: PerspectiveKey; title: string;
  findings: string; risk_level: RiskLevel; status: PerspectiveStatus;
};

export type Analysis = {
  id: number; merchant_id: number; status: AnalysisStatus;
  risk_grade: RiskLevel | null; recommendation: Recommendation | null;
  perspectives: string | null; report: string | null;
  final_decision: Recommendation | null; decision_memo: string | null;
  decided_by: string | null; decided_at: string | null; created_at: string;
};

export type AnalysisWithMerchant = Analysis & {
  merchant_id: number; merchant_name: string; merchant_category: string; business_number: string;
  representative: string | null; address: string | null; submitted_docs: string | null;
};

export type AnalysisListRow = {
  id: number; status: string;
  risk_grade: string | null; recommendation: string | null;
  final_decision: string | null; created_at: string;
  merchant_name: string; merchant_category: string;
  merchant_id: number; business_number: string;
};

export type RecentItem = {
  id: number; status: string;
  risk_grade: string | null; recommendation: string | null;
  final_decision: string | null; created_at: string;
  merchant_name: string; merchant_category: string;
};

export type DashboardData = {
  pending_decision: number;
  high_risk: number;
  throughput: { today: number; this_week: number };
  recommendation_dist: { approved: number; rejected: number; need_info: number; total: number };
  recent: RecentItem[];
};

export type Guideline = { id: number; key: string; title: string; content: string; updated_at: string };
