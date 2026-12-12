// Starter tutorial — "K값, 직접 계산해보기" for competition participants.
// Published 2026-12-12. Korean only for now; the competition page links
// here from both languages. All figures were computed directly from the
// public corrected_data files on 2026-12-12 (see the note at the bottom).
// Source draft:
// ~/workspace/goals/korean-presidential-election-data-analysis-competition-18th-21st/files/starter-tutorial-k-value-2026-12-12.md

import type { Metadata } from 'next';
import CountrySwitch from '../../../components/CountrySwitch';

export const metadata: Metadata = {
  metadataBase: new URL('https://app.ohmycodellc.com'),
  title: '스타터 튜토리얼 — K값, 직접 계산해보기 | 18–21대 대선 데이터 분석 컴피티션',
  description:
    '공개 데이터로 18대 대선 K값을 직접 계산하고 원본까지 거슬러 검증하는 30분 튜토리얼. 18–21대 대선 데이터 분석 컴피티션 참가자용.',
  alternates: {
    canonical: 'https://app.ohmycodellc.com/kr/competition/tutorial',
  },
  openGraph: {
    title: '스타터 튜토리얼 — K값, 직접 계산해보기',
    description:
      '공개 데이터로 18대 대선 K값을 직접 계산하고 원본까지 거슬러 검증하는 30분 튜토리얼.',
    type: 'website',
    locale: 'ko_KR',
    url: 'https://app.ohmycodellc.com/kr/competition/tutorial',
    images: [
      {
        url: '/og/competition.png',
        width: 1200,
        height: 600,
        alt: '18th–21st Presidential Election Data Analysis Competition — Verify with the Originals',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '스타터 튜토리얼 — K값, 직접 계산해보기',
    description:
      '공개 데이터로 18대 대선 K값을 직접 계산하고 원본까지 거슬러 검증하는 30분 튜토리얼.',
    images: ['/og/competition.png'],
  },
};

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="font-medium text-blue-300 hover:underline"
  >
    {children}
  </a>
);

const Code = ({ children }: { children: string }) => (
  <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-white/5 p-4 text-sm leading-relaxed text-neutral-200">
    <code>{children}</code>
  </pre>
);

const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mt-10 text-xl font-bold">{children}</h2>
);

const P = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-3 leading-relaxed text-neutral-300">{children}</p>
);

export default function CompetitionTutorialPage() {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100" lang="ko">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <CountrySwitch lang="ko" active="kr" />

        <a href="/kr/competition" className="text-sm text-blue-300 hover:underline">
          ← 컴피티션 안내로
        </a>

        <div className="mt-4 flex items-center gap-2">
          <span className="rounded bg-amber-400/15 px-2 py-1 text-xs font-medium text-amber-300">
            스타터 튜토리얼
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-bold leading-snug">K값, 직접 계산해보기</h1>
        <p className="mt-2 text-sm text-neutral-400">
          18–21대 대선 데이터 분석 컴피티션 참가자용 · 주최 OhMyCode LLC (Electoral Insights Hub) ·
          후원 JNC TV · 접수 마감 2026년 12월 31일
        </p>

        <P>
          이 튜토리얼은 컴피티션 주제 1(분류기 운영과 K값 분석)을 처음 접하는 분이{' '}
          <strong>30분 안에 실제 데이터로 K값을 직접 계산하고, 그 숫자를 원본까지 거슬러 검증하는
          법</strong>을 익히도록 만들었습니다. 여기 나오는 모든 숫자는 아래 공개 파일에서 직접
          계산한 값입니다. 그대로 따라 하면 같은 숫자가 나옵니다.
        </P>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-neutral-300">
          <li>
            컴피티션 안내: <A href="https://app.ohmycodellc.com/kr/competition">app.ohmycodellc.com/kr/competition</A>
          </li>
          <li>
            참가자 가이드(공식 규칙):{' '}
            <A href="https://app.ohmycodellc.com/kr/competition/guide">app.ohmycodellc.com/kr/competition/guide</A>
          </li>
          <li>
            접수 폼: <A href="https://forms.gle/97UHnHhM1gMDAuQH8">forms.gle/97UHnHhM1gMDAuQH8</A>
          </li>
        </ul>

        <H2>1. K값이 뭔가요</H2>
        <P>
          투표지 분류기는 읽을 수 있는 표를 후보별로 분류하고, 애매한 표는 <strong>미분류</strong>로
          따로 보냅니다. 미분류표는 이후 사람이 확인해 후보별로 집계됩니다.
        </P>
        <P>
          K값은 두 선두 후보의 득표 비율을 <strong>분류표</strong>와 <strong>미분류표</strong>{' '}
          사이에서 비교한 값입니다.
        </P>
        <Code>{'K = (미분류표에서 A후보 / B후보) ÷ (분류표에서 A후보 / B후보)'}</Code>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-neutral-300">
          <li>K = 1이면 두 후보의 표가 같은 비율로 미분류됐다는 뜻입니다.</li>
          <li>
            K &gt; 1이면 A후보의 표가 B후보보다 상대적으로 더 많이 미분류 쪽에 몰렸다는 뜻입니다.
            같은 말로, A후보의 미분류율이 B후보보다 높습니다.
          </li>
        </ul>
        <P>
          <strong>해석 주의.</strong> 미분류표는 무작위 표본이 아닙니다. 분류기는 &ldquo;읽기 애매한
          표&rdquo;를 골라서 미분류로 보냅니다. 그래서 K가 1이 아니라는 사실만으로 원인을 단정할 수
          없습니다. K는 현상을 재는 자이지, 원인에 대한 판결이 아닙니다. 원인을 주장하려면 그 주장을
          뒷받침할 별도의 증거와 검증이 필요합니다. 이 컴피티션의 심사 비중 1위가 검증
          엄밀성(40%)인 이유가 여기에 있습니다.
        </P>

        <H2>2. 데이터 받기</H2>
        <P>
          공개 저장소 <A href="https://github.com/sechan9999/K18to21Election2">github.com/sechan9999/K18to21Election2</A>의{' '}
          <code>corrected_data</code> 폴더에 분석용 파일이 있습니다.
        </P>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-neutral-300">
          <li>
            <code>nec18_newstapa_district.csv</code> — 18대(2012) 분류기 운영 결과, 분류/미분류/수개표
            후보별 득표, 구시군 251개
          </li>
          <li>
            <code>nec19_classifier_district.csv</code> — 19대(2017) 분류기 운영 결과, C(분류)/U(미분류)
            후보별 득표, 구 250개
          </li>
          <li>
            <code>pe18res_corrected.csv</code> 등 — 18~20대 선거구 결과
          </li>
          <li>
            <code>k21_precinct_classified_recheck.csv</code> — 21대(2025) 투표구별 분류/최종/재확인 득표
          </li>
        </ul>
        <P>
          18·19대 분류기 원자료의 출처는{' '}
          <A href="https://data.newstapa.org/datasets/18-19대-대선-투표지-분류기-운영결과">
            뉴스타파 데이터 포털
          </A>
          이며, 원본 개표지는 18~21대 아카이브에서 직접 확인할 수 있습니다(6절).
        </P>
        <P>준비물: Python + pandas (또는 스프레드시트). 아래 코드는 pandas 기준입니다.</P>

        <H2>3. 1단계 — 계산 전에, 합계부터 검증하기</H2>
        <P>분석의 첫 습관은 &ldquo;이 파일이 공식 결과와 맞는가&rdquo;를 확인하는 것입니다.</P>
        <Code>{`import pandas as pd

d18 = pd.read_csv('nec18_newstapa_district.csv')
print(len(d18))                      # 251 (구시군 수)
print(d18['계_박근혜'].sum())        # 15,773,128
print(d18['계_문재인'].sum())        # 14,692,632`}</Code>
        <P>
          두 합계는 18대 대선 공식 득표수와 정확히 일치합니다. 내부 정합성도 확인할 수 있습니다.
          후보별로 <code>분류 + 미분류 + 수개표 = 계</code>가 성립하는지 보세요.
        </P>
        <Code>{`for c in ['박근혜', '문재인']:
    parts = d18[f'분류_{c}'].sum() + d18[f'미분류_{c}'].sum() + d18[f'수개표_{c}'].sum()
    print(c, parts, parts == d18[f'계_{c}'].sum())
# 박근혜 15773128.0 True
# 문재인 14692632.0 True`}</Code>
        <P>
          이 두 줄이 응모작의 &ldquo;검증 방법&rdquo; 항목에 들어갈 문장의 재료입니다.
          &ldquo;파일 합계가 공식 결과와 일치함을 확인했다&rdquo;는, 심사위원이 가장 먼저 보는 종류의
          증거입니다.
        </P>

        <H2>4. 2단계 — 18대 전국 K값 계산하기</H2>
        <Code>{`cp = d18['분류_박근혜'].sum()    # 14,646,362
cm = d18['분류_문재인'].sum()    # 13,679,305
up = d18['미분류_박근혜'].sum()  #    559,138
um = d18['미분류_문재인'].sum()  #    374,615

K = (up / um) / (cp / cm)
print(f'K = {K:.3f}')            # K = 1.394
print(f'미분류율 박근혜 {up/(cp+up)*100:.2f}% / 문재인 {um/(cm+um)*100:.2f}%')
# 미분류율 박근혜 3.68% / 문재인 2.67%`}</Code>
        <P>읽는 법:</P>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-neutral-300">
          <li>
            분류표에서 박근혜 후보는 두 후보 합계의 51.71%를 얻었지만, 미분류표에서는
            59.88%였습니다.
          </li>
          <li>미분류율은 박근혜 3.68%, 문재인 2.67%로, 약 1.01%포인트 차이가 납니다.</li>
          <li>
            전국 합산 기준 K는 <strong>1.394</strong>입니다.
          </li>
        </ul>
        <P>
          여기서 중요한 점 하나. &ldquo;18대 K값 1.5&rdquo;라는 숫자를 들어본 분이 있을 겁니다.
          그런데 방금 계산한 전국 합산 K는 1.394입니다. 어느 쪽이 맞을까요?{' '}
          <strong>둘 다 각자의 계산 방법 안에서는 맞을 수 있습니다.</strong> 다음 단계에서 보듯,
          구시군별 K의 중앙값은 1.467로 또 다릅니다. K는 &ldquo;어떻게 집계했는가&rdquo;에 따라
          값이 달라지는 통계량입니다. 응모작에서는 반드시{' '}
          <strong>집계 방법(전국 합산인지, 지역별 분포의 요약인지, 회귀 추정인지)을 명시</strong>
          하세요. 방법을 밝히지 않은 K값은 검증할 수 없는 숫자이고, 이 컴피티션에서는 검증할 수
          없는 숫자가 실격 사유입니다.
        </P>

        <H2>5. 3단계 — 구시군별로 보기</H2>
        <Code>{`d = d18.copy()
d['K'] = (d['미분류_박근혜'] / d['미분류_문재인']) / (d['분류_박근혜'] / d['분류_문재인'])
print(d['K'].median())                       # 1.467
print(d['K'].quantile([0.25, 0.75]))         # 1.356 ~ 1.592
print((d['K'] > 1).sum(), '/', len(d))       # 249 / 251`}</Code>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-neutral-300">
          <li>구시군 251곳 중 249곳(99.2%)에서 K &gt; 1입니다. 한 방향으로 쏠린 패턴입니다.</li>
          <li>중앙값 1.467, 사분위 범위 1.356~1.592.</li>
        </ul>
        <P>한 곳을 손으로 확인해 봅시다. 서울 종로구:</P>
        <Code>{`j = d18[(d18['시도명'] == '서울') & (d18['구시군명'] == '종로구')].iloc[0]
print(j['분류_박근혜'], j['분류_문재인'])      # 46010 49528
print(j['미분류_박근혜'], j['미분류_문재인'])  #  1447  1134
print((1447/1134) / (46010/49528))             # 1.374`}</Code>
        <P>
          종로구는 분류표에서 문재인 후보가 앞섰지만(49,528 대 46,010), 미분류표에서는 박근혜
          후보가 더 많았습니다(1,447 대 1,134). K = 1.374입니다.
        </P>

        <H2>6. 4단계 — 숫자를 원본까지 거슬러 확인하기</H2>
        <P>
          여기가 이 컴피티션의 핵심입니다. 계산한 숫자가 어디서 왔는지 보여줄 수 있어야 합니다.
        </P>
        <ol className="mt-3 list-decimal space-y-3 pl-5 text-neutral-300">
          <li>
            <strong>아카이브에서 원본 보기.</strong>{' '}
            <A href="https://storage.googleapis.com/k18-archive/index.html">18대 아카이브</A>에서 해당
            지역의 개표 기록 원본 스캔을 열어, 파일의 숫자와 대조합니다. 19·20·21대 아카이브도
            같은 방식으로 공개돼 있습니다.
          </li>
          <li>
            <strong>데이터 탐색 에이전트로 조회하기.</strong>{' '}
            <A href="https://app.ohmycodellc.com/kr/agent">app.ohmycodellc.com/kr/agent</A>에서
            선거구·투표구 단위 득표와 원본 개표지 위치를 조회할 수 있습니다. 단, 에이전트 답변은{' '}
            <strong>조회 기록</strong>이지 출처가 아닙니다. 인용은 원본으로 하세요(가이드 규칙 3.7).
          </li>
          <li>
            <strong>불일치를 찾으면 기록하기.</strong> 원본과 파일이 다른 곳을 찾았다면 감점이
            아니라 분석입니다. 원본을 인용해 문서화한 정정은 가점 요소입니다.
          </li>
        </ol>
        <P>
          응모작의 검증 방법 항목에는 최소한 다음이 들어가야 합니다: 사용한 파일과 버전, 합계 대조
          결과, 원본 대조를 한 표본의 범위, 불일치를 처리한 방식.
        </P>

        <H2>7. 5단계 — 19대로 확장하기, 그리고 21대의 차이</H2>
        <P>같은 코드를 19대 파일에 적용하면:</P>
        <Code>{`d19 = pd.read_csv('nec19_classifier_district.csv')
cm19, ch19 = d19['C문'].sum(), d19['C홍'].sum()   # 분류: 문재인 12,875,595 / 홍준표 7,416,023
um19, uh19 = d19['U문'].sum(), d19['U홍'].sum()   # 미분류: 문재인 428,522 / 홍준표 396,454
print((um19/uh19) / (cm19/ch19))                   # 0.623`}</Code>
        <P>
          19대는 문재인 후보를 기준으로 잡으면 K = 0.623, 즉 방향이 반대입니다. 미분류율은 문재인
          3.22%, 홍준표 5.07%입니다. <strong>기준 후보를 누구를 잡았는지</strong>를 반드시
          밝히세요. 기준을 바꾸면 K는 역수가 됩니다.
        </P>
        <P>
          주의할 점: 19대 파일의 합계(T문 13,304,117)는 분류기로 개표한 부분만의 합계로, 수개표분이
          포함된 공식 득표수와는 다릅니다. 파일의 범위를 확인하지 않고 공식 수치와 비교하면
          &ldquo;불일치&rdquo;를 잘못 보고하게 됩니다. 범위 확인도 검증의 일부입니다.
        </P>
        <P>
          21대(2025)는 구조가 다릅니다. 미분류표 집계가 따로 공개되지 않아 18·19대와 같은 방식의
          K값 계산이 바로 되지 않습니다. 대신 <code>k21_precinct_classified_recheck.csv</code>에
          투표구별 분류/최종/재확인 득표가 있어, &ldquo;분류 결과와 최종 확정 사이의 차이&rdquo;라는
          다른 질문을 던질 수 있습니다. 이 차이를 어떻게 다룰지가 주제 2(선거 간 개표 패턴 비교)의
          좋은 출발점입니다.
        </P>

        <H2>8. 튜토리얼에서 응모작으로</H2>
        <P>
          여기까지 따라 했다면 이미 응모작의 뼈대가 있습니다. 다음 중 하나로 확장해 보세요.
        </P>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-neutral-300">
          <li>
            <strong>주제 1 (분류기·K값):</strong> 지역·연령 구성·미분류율과 K의 관계, 18대와 19대의
            패턴 비교, 집계 방법에 따른 K의 민감도 분석.
          </li>
          <li>
            <strong>주제 2 (개표 패턴 비교):</strong> 18~21대 사이 분류기 운영과 보고 방식이 어떻게
            바뀌었는지, 21대 재확인 데이터로 본 분류-최종 차이의 분포.
          </li>
          <li>
            <strong>주제 3 (시각화·대시보드):</strong> 독자가 모든 수치를 원본 개표지까지 거슬러
            확인할 수 있는 인터랙티브 결과물. 이 튜토리얼의 종로구 예시처럼 &ldquo;숫자 →
            원본&rdquo; 경로를 화면에 보여주는 것이 핵심입니다.
          </li>
          <li>
            <strong>자유 주제:</strong> 위 세 가지 밖의 질문도 환영합니다.
          </li>
        </ul>
        <P>
          심사 기준은 검증 엄밀성 40%, 분석 통찰 30%, 재현가능성·명확성 20%, 발표 10%입니다. 화려한
          모델보다, <strong>숫자 하나하나가 원본으로 추적되는 분석</strong>이 높은 점수를 받습니다.
        </P>

        <h3 className="mt-8 text-lg font-bold">제출 전 체크리스트</h3>
        <ul className="mt-3 space-y-2 text-neutral-300">
          <li>☐ 공개 링크(GitHub 저장소 또는 공개 대시보드) — 비공개는 심사 제외</li>
          <li>☐ 모든 수치에 출처와 집계 방법 명시</li>
          <li>☐ 검증 방법 항목 작성 (합계 대조, 원본 대조 범위, 불일치 처리)</li>
          <li>☐ 중립성 규칙 확인 — 공식 발표 수치만 다루고, 후보·정당·정책에 대한 추천·평가 없음</li>
          <li>☐ AI 도구를 썼다면 사용 사실을 밝히되, AI 출력이 아닌 원본을 출처로 인용</li>
          <li>
            ☐ 접수 폼 제출:{' '}
            <A href="https://forms.gle/97UHnHhM1gMDAuQH8">forms.gle/97UHnHhM1gMDAuQH8</A> (마감 전
            재제출 가능, 최신본 기준)
          </li>
        </ul>
        <P>
          문의: <A href="mailto:tcgyver@jnctv.com">tcgyver@jnctv.com</A>
        </P>

        <p className="mt-10 border-t border-white/10 pt-4 text-sm text-neutral-400">
          이 튜토리얼의 숫자는 공개 저장소 <code>corrected_data</code> 파일에서 2026년 12월 12일
          직접 계산했습니다. 파일이 갱신되면 숫자가 달라질 수 있으니, 응모작에는 사용한 파일의
          날짜나 커밋을 함께 적어 주세요.
        </p>
      </div>
    </div>
  );
}
