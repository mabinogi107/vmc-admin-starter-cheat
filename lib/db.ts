import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

let db: Database.Database | null = null;

export function getDB(): Database.Database {
  if (db) return db;
  const dataDir = path.join(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'admin.db');
  db = new Database(dbPath);
  const schema = fs.readFileSync(path.join(process.cwd(), 'schema.sql'), 'utf-8');
  db.exec(schema);
  seedIfEmpty(db);
  return db;
}

function seedIfEmpty(database: Database.Database) {
  const count = (database.prepare('SELECT COUNT(*) as cnt FROM merchants').get() as { cnt: number }).cnt;
  if (count > 0) return;

  database.transaction(() => {
    // 가맹점 6건 삽입
    const insertMerchant = database.prepare(
      `INSERT INTO merchants (name, business_number, representative, category, address, submitted_docs)
       VALUES (@name, @business_number, @representative, @category, @address, @submitted_docs)`
    );

    const m1 = insertMerchant.run({
      name: '에듀테크 주식회사',
      business_number: '123-45-67890',
      representative: '김영수',
      category: '온라인 교육',
      address: '서울특별시 강남구 테헤란로 152',
      submitted_docs: '사업자등록증 첨부, 교육 플랫폼 운영 3년차, 월 거래 예상액 500만원',
    });

    const m2 = insertMerchant.run({
      name: '중고나라 파트너스',
      business_number: '234-56-78901',
      representative: '이철수',
      category: '중고거래 중개 플랫폼',
      address: '서울특별시 마포구 양화로 45',
      submitted_docs: '사업자등록증 첨부, 개인간 거래 중개 서비스, 월 거래 예상액 2000만원, 일부 고가 전자제품 거래 포함',
    });

    const m3 = insertMerchant.run({
      name: '대출왕 파이낸셜',
      business_number: '345-67-89012',
      representative: '박민준',
      category: '대부업',
      address: '서울특별시 종로구 종로 1가 100',
      submitted_docs: '대부업 등록증, 월 예상 대출 취급액 5억원, 단기 고금리 대출 상품 운영',
    });

    const m4 = insertMerchant.run({
      name: '행복한 커피로스터스',
      business_number: '456-78-90123',
      representative: '최수진',
      category: '음식점업(카페)',
      address: '경기도 성남시 분당구 판교로 235',
      submitted_docs: '사업자등록증, 위생교육 이수증, 가맹점 계약서, 월 예상 카드매출 800만원',
    });

    const m5 = insertMerchant.run({
      name: '행운카지노클럽',
      business_number: '567-89-01234',
      representative: '정동욱',
      category: '오락 및 사행산업',
      address: '인천광역시 연수구 컨벤시아대로 165',
      submitted_docs: '사업자등록증 첨부, 게임 커뮤니티 사이트 운영, 유료 아이템 판매 포함',
    });

    const m6 = insertMerchant.run({
      name: '클라우드소프트 테크',
      business_number: '678-90-12345',
      representative: '한지민',
      category: '소프트웨어 개발 및 공급',
      address: '서울특별시 서초구 서초대로 301',
      submitted_docs: '사업자등록증, ISO 9001 인증, B2B SaaS 솔루션, 월 예상 구독매출 1500만원',
    });

    // 완료 분석 4건
    const insertAnalysis = database.prepare(
      `INSERT INTO analyses
         (merchant_id, status, risk_grade, recommendation, perspectives, report, final_decision, decision_memo, decided_by, decided_at)
       VALUES
         (@merchant_id, @status, @risk_grade, @recommendation, @perspectives, @report, @final_decision, @decision_memo, @decided_by, @decided_at)`
    );

    // 가맹점1 (에듀테크) - 저위험
    const p1 = JSON.stringify([
      { key: 'identity', title: '신원 확인', findings: '사업자등록번호 확인 완료, 대표자 정보 일치', risk_level: 'low', status: 'completed' },
      { key: 'industry', title: '업종 위험도', findings: '온라인 교육은 저위험 업종으로 분류됩니다', risk_level: 'low', status: 'completed' },
      { key: 'reputation', title: '평판/부정이력', findings: '부정 이력 없음 확인', risk_level: 'low', status: 'completed' },
      { key: 'documents', title: '제출서류 정합성', findings: '제출 서류와 입력 정보 일치', risk_level: 'low', status: 'completed' },
    ]);
    insertAnalysis.run({
      merchant_id: m1.lastInsertRowid,
      status: 'completed',
      risk_grade: 'low',
      recommendation: 'approved',
      perspectives: p1,
      report: '교육 관련 합법적 비즈니스로 위험도가 낮습니다. 신원 확인 완료, 저위험 업종, 부정 이력 없음, 제출 서류 정상.',
      final_decision: null,
      decision_memo: null,
      decided_by: null,
      decided_at: null,
    });

    // 가맹점3 (대출왕) - 고위험
    const p3 = JSON.stringify([
      { key: 'identity', title: '신원 확인', findings: '사업자등록번호 확인 완료, 대부업 등록 이력 확인', risk_level: 'medium', status: 'completed' },
      { key: 'industry', title: '업종 위험도', findings: '대부업은 고위험 규제 업종으로 분류됩니다. 고금리 단기 대출 취급으로 민원 위험이 높습니다', risk_level: 'high', status: 'completed' },
      { key: 'reputation', title: '평판/부정이력', findings: '고금리 대출 관련 소비자 불만 사례 다수 확인', risk_level: 'high', status: 'completed' },
      { key: 'documents', title: '제출서류 정합성', findings: '대부업 등록증 제출, 서류는 형식상 이상 없음', risk_level: 'low', status: 'completed' },
    ]);
    insertAnalysis.run({
      merchant_id: m3.lastInsertRowid,
      status: 'completed',
      risk_grade: 'high',
      recommendation: 'rejected',
      perspectives: p3,
      report: '대부업은 고위험 업종으로 분류됩니다. 규제 대상 업종이며 고금리 단기 대출 취급으로 인한 민원 위험이 높습니다. 거절 권고.',
      final_decision: null,
      decision_memo: null,
      decided_by: null,
      decided_at: null,
    });

    // 가맹점5 (행운카지노) - 고위험
    const p5 = JSON.stringify([
      { key: 'identity', title: '신원 확인', findings: '사업자등록번호 확인 완료, 대표자 정보 일치', risk_level: 'low', status: 'completed' },
      { key: 'industry', title: '업종 위험도', findings: '사행산업 및 오락 업종으로 PG사 취급 금지 업종에 해당합니다', risk_level: 'high', status: 'completed' },
      { key: 'reputation', title: '평판/부정이력', findings: '사행성 게임 및 유료 아이템 판매 관련 민원 이력 확인', risk_level: 'high', status: 'completed' },
      { key: 'documents', title: '제출서류 정합성', findings: '제출 서류와 입력 정보 일치하나 업종 자체가 금지 대상', risk_level: 'high', status: 'completed' },
    ]);
    insertAnalysis.run({
      merchant_id: m5.lastInsertRowid,
      status: 'completed',
      risk_grade: 'high',
      recommendation: 'rejected',
      perspectives: p5,
      report: '사행산업 관련 업종으로 PG사 취급 금지 업종에 해당합니다. 즉시 거절 권고.',
      final_decision: null,
      decision_memo: null,
      decided_by: null,
      decided_at: null,
    });

    // 가맹점6 (클라우드소프트) - 저위험, 최종결정 완료
    const p6 = JSON.stringify([
      { key: 'identity', title: '신원 확인', findings: '사업자등록번호 확인 완료, 대표자 정보 일치', risk_level: 'low', status: 'completed' },
      { key: 'industry', title: '업종 위험도', findings: 'B2B SaaS 소프트웨어 개발업은 저위험 업종입니다', risk_level: 'low', status: 'completed' },
      { key: 'reputation', title: '평판/부정이력', findings: '부정 이력 없음 확인, ISO 인증 보유로 신뢰도 높음', risk_level: 'low', status: 'completed' },
      { key: 'documents', title: '제출서류 정합성', findings: '사업자등록증, ISO 9001 인증서 제출, 서류 정합성 이상 없음', risk_level: 'low', status: 'completed' },
    ]);
    insertAnalysis.run({
      merchant_id: m6.lastInsertRowid,
      status: 'completed',
      risk_grade: 'low',
      recommendation: 'approved',
      perspectives: p6,
      report: 'B2B SaaS 기업으로 안정적인 비즈니스 모델을 가지고 있습니다. 저위험 업종, 인증 서류 완비, 승인 권고.',
      final_decision: 'approved',
      decision_memo: '서류 검토 완료, 이상 없음',
      decided_by: '김컴플라이언스',
      decided_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
    });

    // 대기 분석 2건 (가맹점 2, 4)
    const insertPending = database.prepare(
      `INSERT INTO analyses (merchant_id, status) VALUES (@merchant_id, 'pending')`
    );
    insertPending.run({ merchant_id: m2.lastInsertRowid });
    insertPending.run({ merchant_id: m4.lastInsertRowid });

    // 가이드라인 5건
    const insertGuideline = database.prepare(
      `INSERT INTO guidelines (key, title, content) VALUES (@key, @title, @content)`
    );
    insertGuideline.run({
      key: 'identity',
      title: '신원 확인',
      content: '사업자등록번호, 대표자명, 법인 설립 이력 등 신원 정보의 유효성과 일관성을 확인하라. 사업자등록번호 10자리 형식 확인, 대표자명과 등록 정보 일치 여부, 법인 설립일과 업력 등을 종합적으로 검토하라. 허위 정보나 이상 징후가 있는지 판단하라.',
    });
    insertGuideline.run({
      key: 'industry',
      title: '업종 위험도',
      content: '해당 업종의 일반적인 위험도를 평가하라. 도박, 성인, 대부업, 가상자산 거래, 다단계 판매, 사행성 게임 등 고위험/금칙 업종 여부를 반드시 확인하라. 금지 업종은 즉시 high로 판정하고, 중고거래/온라인 플랫폼 등 중위험 업종은 medium, 일반 소매/서비스업은 low로 판정하라.',
    });
    insertGuideline.run({
      key: 'reputation',
      title: '평판/부정이력',
      content: '상호명과 사업자 정보를 기반으로 온라인 평판, 민원, 뉴스, 부정적 이력 등을 검토하라. 관련 기사나 사기 이력, 불법 영업 이력, 소비자 피해 이력이 있는지 확인하라. 확인된 부정적 이력이 있으면 high, 의심 정황만 있으면 medium, 이상 없으면 low로 판정하라.',
    });
    insertGuideline.run({
      key: 'documents',
      title: '제출서류 정합성',
      content: '제출된 서류 내용과 입력한 가맹점 정보가 일치하는지 검토하라. 사업자등록증의 상호명·대표자·업종이 입력 정보와 맞는지, 제출 서류에 빠진 항목이나 모순이 없는지 확인하라. 정보 불일치나 서류 누락이 심각하면 high, 경미한 불일치면 medium, 이상 없으면 low로 판정하라.',
    });
    insertGuideline.run({
      key: 'judgment',
      title: '종합판정',
      content: '4개 관점(신원확인, 업종위험도, 평판/부정이력, 제출서류 정합성)의 분석 결과를 종합하여 서술 보고서를 작성하라. 각 관점의 주요 발견사항을 요약하고, 전체적인 위험 프로파일을 설명하라. 최종 등급과 권고는 시스템이 결정하므로, 보고서는 근거와 맥락을 중심으로 2~4문장으로 서술하라.',
    });

    // 설정 1건
    database.prepare(`INSERT INTO settings (key, value) VALUES ('reviewer_name', '김컴플라이언스')`).run();
  })();
}
