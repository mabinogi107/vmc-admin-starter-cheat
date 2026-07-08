import { getDB } from '@/lib/db';
import { spawn } from 'child_process';
import type { PerspectiveResult, RiskLevel, Recommendation } from '@/types';

const PERSPECTIVES = [
  { key: 'identity', title: '신원 확인' },
  { key: 'industry', title: '업종 위험도' },
  { key: 'reputation', title: '평판/부정이력' },
  { key: 'documents', title: '제출서류 정합성' },
];

const DEFAULT_GUIDELINES: Record<string, string> = {
  identity: '사업자등록번호, 대표자명, 법인 설립 이력 등 신원 정보의 유효성과 일관성을 확인하라. 허위 정보나 이상 징후가 있는지 판단하라.',
  industry: '해당 업종의 일반적인 위험도를 평가하라. 도박, 성인, 대부업, 가상자산 등 고위험 업종 여부를 반드시 확인하라.',
  reputation: '상호명과 사업자 정보를 기반으로 온라인 평판, 민원, 뉴스, 부정적 이력 등을 조사하라.',
  documents: '제출된 서류 내용과 입력한 가맹점 정보가 일치하는지 검토하라. 불일치나 누락이 있는지 확인하라.',
  judgment: '4개 관점의 분석 결과를 종합하여 서술 보고서를 작성하라.',
};

function spawnClaude(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn('claude', ['-p', prompt], { stdio: ['pipe', 'pipe', 'pipe'] });
    proc.stdin?.end();
    let output = '';
    proc.stdout?.on('data', (chunk: Buffer) => { output += chunk.toString(); });
    proc.on('close', (code) => {
      if (code !== 0) reject(new Error(`claude exited with code ${code}`));
      else resolve(output);
    });
    proc.on('error', reject);
  });
}

function computeGrade(perspectives: PerspectiveResult[]): { risk_grade: RiskLevel; recommendation: Recommendation } {
  const completedLevels = perspectives
    .filter(p => p.status === 'completed')
    .map(p => p.risk_level);

  const hasFailure = perspectives.some(p => p.status === 'failed');

  let risk_grade: RiskLevel;
  if (completedLevels.includes('high')) {
    risk_grade = 'high';
  } else if (completedLevels.includes('medium')) {
    risk_grade = 'medium';
  } else if (completedLevels.length > 0) {
    risk_grade = 'low';
  } else {
    risk_grade = 'medium';
  }

  let recommendation: Recommendation;
  if (risk_grade === 'high') {
    recommendation = 'rejected';
  } else if (risk_grade === 'medium') {
    recommendation = 'need_info';
  } else {
    recommendation = 'approved';
  }

  if (hasFailure && recommendation === 'approved') {
    recommendation = 'need_info';
    if (risk_grade === 'low') risk_grade = 'medium';
  }

  return { risk_grade, recommendation };
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDB();
  const analysisId = parseInt(id);

  const analysis = db.prepare(`
    SELECT a.*, m.name, m.business_number, m.representative, m.category, m.address, m.submitted_docs
    FROM analyses a JOIN merchants m ON m.id = a.merchant_id
    WHERE a.id = ?
  `).get(analysisId) as Record<string, string> | undefined;

  if (!analysis) return new Response('Not found', { status: 404 });
  if (analysis.status !== 'pending' && analysis.status !== 'failed') {
    return new Response('Already running or completed', { status: 400 });
  }

  const guidelineRows = db.prepare('SELECT key, content FROM guidelines').all() as { key: string; content: string }[];
  const guidelineMap = Object.fromEntries(guidelineRows.map((g) => [g.key, g.content]));

  db.prepare('UPDATE analyses SET status = ? WHERE id = ?').run('running', analysisId);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      try {
        async function runPerspective(
          key: string,
          title: string,
          onStart: () => void
        ): Promise<PerspectiveResult> {
          onStart();
          const guidelineContent = guidelineMap[key] ?? DEFAULT_GUIDELINES[key] ?? '';
          const prompt = `당신은 PG사 컴플라이언스 분석 에이전트입니다. 아래 가맹점을 ${title} 관점에서만 분석하세요.

## 가맹점 정보
- 상호명: ${analysis!.name}
- 사업자등록번호: ${analysis!.business_number}
- 대표자명: ${analysis!.representative ?? '미제공'}
- 업종: ${analysis!.category}
- 주소: ${analysis!.address ?? '미제공'}
- 제출 서류 및 정보: ${analysis!.submitted_docs ?? '없음'}

## 분석 지침
${guidelineContent}

반드시 아래 JSON 형식으로만 응답하세요. JSON 외 다른 텍스트는 절대 포함하지 마세요:
{"findings": "분석 내용을 2~4문장으로 상세히 작성", "risk_level": "low"}

risk_level 값: low | medium | high`;

          try {
            const output = await spawnClaude(prompt);
            const jsonMatch = output.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error('No JSON in output');
            const parsed = JSON.parse(jsonMatch[0]);
            const result: PerspectiveResult = {
              key: key as PerspectiveResult['key'],
              title,
              findings: parsed.findings ?? '분석 내용 없음',
              risk_level: parsed.risk_level ?? 'low',
              status: 'completed',
            };
            send('perspective_done', { key, title, risk_level: result.risk_level, status: 'completed' });
            return result;
          } catch {
            const result: PerspectiveResult = {
              key: key as PerspectiveResult['key'],
              title,
              findings: '분석 중 오류가 발생했습니다.',
              risk_level: 'low',
              status: 'failed',
            };
            send('perspective_done', { key, title, risk_level: result.risk_level, status: 'failed' });
            return result;
          }
        }

        const perspectivePromises = PERSPECTIVES.map(({ key, title }) =>
          runPerspective(key, title, () => {
            send('perspective_start', { key, title });
          })
        );

        const perspectives = await Promise.all(perspectivePromises);

        const allFailed = perspectives.every(p => p.status === 'failed');
        if (allFailed) {
          db.prepare('UPDATE analyses SET status = ? WHERE id = ?').run('failed', analysisId);
          send('error', '모든 관점 분석이 실패했습니다. 다시 시도해주세요.');
          controller.close();
          return;
        }

        send('synthesis_start', {});

        const [identityResult, industryResult, reputationResult, documentsResult] = perspectives;
        const judgmentGuideline = guidelineMap['judgment'] ?? DEFAULT_GUIDELINES.judgment;

        const synthesisPrompt = `당신은 PG사 컴플라이언스 종합판정 에이전트입니다. 아래 4개 관점 분석 결과를 종합하여 서술 보고서를 작성하세요.

## 가맹점: ${analysis.name} (${analysis.category})

## 관점별 분석 결과
[신원 확인] 위험도: ${identityResult.risk_level}
${identityResult.findings}

[업종 위험도] 위험도: ${industryResult.risk_level}
${industryResult.findings}

[평판/부정이력] 위험도: ${reputationResult.risk_level}
${reputationResult.findings}

[제출서류 정합성] 위험도: ${documentsResult.risk_level}
${documentsResult.findings}

## 종합판정 지침
${judgmentGuideline}

위 관점들의 주요 발견사항을 종합하여 서술 보고서를 3~5문장으로 작성하세요.
등급과 권고는 시스템이 결정하므로, 보고서는 근거와 맥락만 서술하세요.
JSON 없이 순수 텍스트로만 응답하세요.`;

        const report = await spawnClaude(synthesisPrompt);
        const { risk_grade, recommendation } = computeGrade(perspectives);

        db.prepare(`
          UPDATE analyses SET
            status = 'completed',
            risk_grade = ?,
            recommendation = ?,
            perspectives = ?,
            report = ?
          WHERE id = ?
        `).run(risk_grade, recommendation, JSON.stringify(perspectives), report.trim(), analysisId);

        send('done', { risk_grade, recommendation, perspectives, report: report.trim() });
      } catch {
        db.prepare('UPDATE analyses SET status = ? WHERE id = ?').run('failed', analysisId);
        send('error', '분석 중 오류가 발생했습니다.');
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
