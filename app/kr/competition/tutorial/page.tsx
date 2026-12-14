// Starter tutorial — "K값, 직접 계산해보기" / "Compute the K-value
// yourself" for competition participants. Published 2026-12-12;
// English version added 2026-12-14. Bilingual: ?lang=ko renders the
// Korean tutorial, ?lang=en the English one (canonical English route:
// /en/competition/tutorial). All figures were computed directly from
// the public corrected_data files on 2026-12-12 (see the note at the
// bottom). Source draft:
// ~/workspace/goals/korean-presidential-election-data-analysis-competition-18th-21st/files/starter-tutorial-k-value-2026-12-12.md

import type { Metadata } from 'next';
import CountrySwitch from '../../../components/CountrySwitch';
import type { Lang } from '../../../us/lib/i18n';

type SearchParams = { lang?: string };

function langFrom(params: SearchParams): Lang {
  return params.lang === 'en' ? 'en' : 'ko';
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const lang = langFrom(await searchParams);
  const title =
    lang === 'ko'
      ? '스타터 튜토리얼 — K값, 직접 계산해보기 | 18–21대 대선 데이터 분석 컴피티션'
      : 'Starter Tutorial — Compute the K-value Yourself | 18th–21st Presidential Election Data Analysis Competition';
  const description =
    lang === 'ko'
      ? '공개 데이터로 18대 대선 K값을 직접 계산하고 원본까지 거슬러 검증하는 30분 튜토리얼. 18–21대 대선 데이터 분석 컴피티션 참가자용.'
      : 'A 30-minute tutorial: compute the K-value for the 18th presidential election from public data and verify the numbers back to the originals. For participants in the 18th–21st Presidential Election Data Analysis Competition.';
  const ogTitle =
    lang === 'ko'
      ? '스타터 튜토리얼 — K값, 직접 계산해보기'
      : 'Starter Tutorial — Compute the K-value Yourself';
  const ogDescription =
    lang === 'ko'
      ? '공개 데이터로 18대 대선 K값을 직접 계산하고 원본까지 거슬러 검증하는 30분 튜토리얼.'
      : 'A 30-minute tutorial: compute the K-value for the 18th presidential election from public data and verify the numbers back to the originals.';
  const canonical =
    lang === 'ko'
      ? 'https://app.ohmycodellc.com/kr/competition/tutorial'
      : 'https://app.ohmycodellc.com/en/competition/tutorial';
  return {
    metadataBase: new URL('https://app.ohmycodellc.com'),
    title,
    description,
    alternates: {
      canonical,
      languages: {
        ko: 'https://app.ohmycodellc.com/kr/competition/tutorial',
        en: 'https://app.ohmycodellc.com/en/competition/tutorial',
      },
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      type: 'website',
      locale: lang === 'ko' ? 'ko_KR' : 'en_US',
      url: canonical,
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
      title: ogTitle,
      description: ogDescription,
      images: ['/og/competition.png'],
    },
  };
}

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

const UL = ({ children }: { children: React.ReactNode }) => (
  <ul className="mt-3 list-disc space-y-2 pl-5 text-neutral-300">{children}</ul>
);

function KoreanBody() {
  return (
    <>
      <P>
        이 튜토리얼은 컴피티션 주제 1(분류기 운영과 K값 분석)을 처음 접하는 분이{' '}
        <strong>30분 안에 실제 데이터로 K값을 직접 계산하고, 그 숫자를 원본까지 거슬러 검증하는
        법</strong>을 익히도록 만들었습니다. 여기 나오는 모든 숫자는 아래 공개 파일에서 직접
        계산한 값입니다. 그대로 따라 하면 같은 숫자가 나옵니다.
      </P>
      <UL>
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
      </UL>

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
      <UL>
        <li>K = 1이면 두 후보의 표가 같은 비율로 미분류됐다는 뜻입니다.</li>
        <li>
          K &gt; 1이면 A후보의 표가 B후보보다 상대적으로 더 많이 미분류 쪽에 몰렸다는 뜻입니다.
          같은 말로, A후보의 미분류율이 B후보보다 높습니다.
        </li>
      </UL>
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
      <UL>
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
      </UL>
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
      <UL>
        <li>
          분류표에서 박근혜 후보는 두 후보 합계의 51.71%를 얻었지만, 미분류표에서는
          59.88%였습니다.
        </li>
        <li>미분류율은 박근혜 3.68%, 문재인 2.67%로, 약 1.01%포인트 차이가 납니다.</li>
        <li>
          전국 합산 기준 K는 <strong>1.394</strong>입니다.
        </li>
      </UL>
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
      <UL>
        <li>구시군 251곳 중 249곳(99.2%)에서 K &gt; 1입니다. 한 방향으로 쏠린 패턴입니다.</li>
        <li>중앙값 1.467, 사분위 범위 1.356~1.592.</li>
      </UL>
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
      <UL>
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
      </UL>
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
    </>
  );
}

function EnglishBody() {
  return (
    <>
      <P>
        This tutorial is for participants new to Topic 1 (ballot-classifier operations and K-value
        analysis). In <strong>30 minutes, you will compute the K-value yourself from real data and
        learn how to verify those numbers back to the original records</strong>. Every figure here
        was computed directly from the public files below. Follow along and you will get the same
        numbers.
      </P>
      <UL>
        <li>
          Competition page: <A href="https://app.ohmycodellc.com/en/competition">app.ohmycodellc.com/en/competition</A>
        </li>
        <li>
          Participant Guide (official rules):{' '}
          <A href="https://app.ohmycodellc.com/en/competition/guide">app.ohmycodellc.com/en/competition/guide</A>
        </li>
        <li>
          Entry form: <A href="https://forms.gle/97UHnHhM1gMDAuQH8">forms.gle/97UHnHhM1gMDAuQH8</A>
        </li>
      </UL>
      <P>
        A note before we start: the column names in the data files are in Korean, exactly as
        published. The code below uses them as-is, with English comments explaining each one.
      </P>

      <H2>1. What is the K-value?</H2>
      <P>
        A ballot classifier sorts readable ballots by candidate and sets ambiguous ones aside as{' '}
        <strong>unclassified</strong>. The unclassified ballots are then checked by people and
        tallied by candidate.
      </P>
      <P>
        The K-value compares the two leading candidates&apos; vote ratio between the{' '}
        <strong>classified</strong> ballots and the <strong>unclassified</strong> ballots.
      </P>
      <Code>{'K = (Candidate A / Candidate B among unclassified) ÷ (Candidate A / Candidate B among classified)'}</Code>
      <UL>
        <li>K = 1 means both candidates&apos; ballots were set aside as unclassified at the same rate.</li>
        <li>
          K &gt; 1 means Candidate A&apos;s ballots ended up in the unclassified pile relatively
          more than Candidate B&apos;s. In other words, Candidate A&apos;s unclassified rate is
          higher than Candidate B&apos;s.
        </li>
      </UL>
      <P>
        <strong>Interpretation caution.</strong> The unclassified ballots are not a random sample.
        The classifier deliberately picks out ballots that are &ldquo;hard to read&rdquo; and sends
        them to the unclassified pile. So the mere fact that K is not 1 does not establish a cause.
        K is a ruler that measures a phenomenon, not a verdict on its cause. Claiming a cause
        requires separate evidence and verification to support that claim. That is why verification
        rigor carries the largest judging weight (40%) in this competition.
      </P>

      <H2>2. Getting the data</H2>
      <P>
        The analysis files are in the <code>corrected_data</code> folder of the public repository{' '}
        <A href="https://github.com/sechan9999/K18to21Election2">github.com/sechan9999/K18to21Election2</A>.
      </P>
      <UL>
        <li>
          <code>nec18_newstapa_district.csv</code> — 18th election (2012) classifier operations:
          classified / unclassified / hand-counted votes by candidate, 251 districts
        </li>
        <li>
          <code>nec19_classifier_district.csv</code> — 19th election (2017) classifier operations:
          C (classified) / U (unclassified) votes by candidate, 250 districts
        </li>
        <li>
          <code>pe18res_corrected.csv</code> and similar — district-level results for the 18th–20th
          elections
        </li>
        <li>
          <code>k21_precinct_classified_recheck.csv</code> — 21st election (2025) classified /
          final / recheck votes by precinct
        </li>
      </UL>
      <P>
        The 18th and 19th classifier source data come from the{' '}
        <A href="https://data.newstapa.org/datasets/18-19대-대선-투표지-분류기-운영결과">
          Newstapa data portal
        </A>
        , and the original tally sheets can be checked directly in the 18th–21st archives
        (Section 6).
      </P>
      <P>What you need: Python + pandas (or a spreadsheet). The code below uses pandas.</P>

      <H2>3. Step 1 — Before computing, verify the totals</H2>
      <P>
        The first habit of analysis is checking: &ldquo;Does this file match the official
        result?&rdquo;
      </P>
      <Code>{`import pandas as pd

d18 = pd.read_csv('nec18_newstapa_district.csv')
print(len(d18))                      # 251 (number of districts)
print(d18['계_박근혜'].sum())        # 15,773,128  (total, Park Geun-hye)
print(d18['계_문재인'].sum())        # 14,692,632  (total, Moon Jae-in)`}</Code>
      <P>
        Both totals match the official vote counts for the 18th presidential election exactly. You
        can also check internal consistency: for each candidate,{' '}
        <code>classified + unclassified + hand-counted = total</code> should hold.
      </P>
      <Code>{`for c in ['박근혜', '문재인']:  # Park Geun-hye, Moon Jae-in
    parts = d18[f'분류_{c}'].sum() + d18[f'미분류_{c}'].sum() + d18[f'수개표_{c}'].sum()
    print(c, parts, parts == d18[f'계_{c}'].sum())
# 박근혜 15773128.0 True
# 문재인 14692632.0 True`}</Code>
      <P>
        These two lines are the raw material for the &ldquo;verification method&rdquo; section of
        your entry. &ldquo;We confirmed the file totals match the official results&rdquo; is exactly
        the kind of evidence judges look for first.
      </P>

      <H2>4. Step 2 — Computing the national K-value for the 18th election</H2>
      <Code>{`cp = d18['분류_박근혜'].sum()    # classified, Park:      14,646,362
cm = d18['분류_문재인'].sum()    # classified, Moon:      13,679,305
up = d18['미분류_박근혜'].sum()  # unclassified, Park:       559,138
um = d18['미분류_문재인'].sum()  # unclassified, Moon:       374,615

K = (up / um) / (cp / cm)
print(f'K = {K:.3f}')            # K = 1.394
print(f'unclassified rate Park {up/(cp+up)*100:.2f}% / Moon {um/(cm+um)*100:.2f}%')
# unclassified rate Park 3.68% / Moon 2.67%`}</Code>
      <P>How to read this:</P>
      <UL>
        <li>
          Among classified ballots, Park Geun-hye took 51.71% of the two candidates&apos; combined
          votes; among unclassified ballots, 59.88%.
        </li>
        <li>
          The unclassified rates are 3.68% for Park and 2.67% for Moon, a gap of about 1.01
          percentage points.
        </li>
        <li>
          Aggregated nationally, K is <strong>1.394</strong>.
        </li>
      </UL>
      <P>
        One important point. You may have heard the figure &ldquo;the 18th-election K-value is
        1.5.&rdquo; Yet the national aggregate we just computed is 1.394. Which is right?{' '}
        <strong>Both can be right within their own method of computation.</strong> As the next step
        shows, the median of district-level K values is 1.467, different again. K is a statistic
        whose value depends on <em>how you aggregate</em>. In your entry, always{' '}
        <strong>state the aggregation method (national aggregate, summary of the regional
        distribution, regression estimate, and so on)</strong>. A K-value without a stated method
        is a number that cannot be verified, and in this competition an unverifiable number is
        grounds for disqualification.
      </P>

      <H2>5. Step 3 — Looking district by district</H2>
      <Code>{`d = d18.copy()
d['K'] = (d['미분류_박근혜'] / d['미분류_문재인']) / (d['분류_박근혜'] / d['분류_문재인'])
print(d['K'].median())                       # 1.467
print(d['K'].quantile([0.25, 0.75]))         # 1.356 ~ 1.592
print((d['K'] > 1).sum(), '/', len(d))       # 249 / 251`}</Code>
      <UL>
        <li>K &gt; 1 in 249 of 251 districts (99.2%). The pattern leans one way.</li>
        <li>Median 1.467, interquartile range 1.356–1.592.</li>
      </UL>
      <P>Let&apos;s check one district by hand: Jongno-gu, Seoul.</P>
      <Code>{`j = d18[(d18['시도명'] == '서울') & (d18['구시군명'] == '종로구')].iloc[0]  # Seoul, Jongno-gu
print(j['분류_박근혜'], j['분류_문재인'])      # classified:    46010 49528
print(j['미분류_박근혜'], j['미분류_문재인'])  # unclassified:   1447  1134
print((1447/1134) / (46010/49528))             # 1.374`}</Code>
      <P>
        In Jongno-gu, Moon Jae-in led among classified ballots (49,528 to 46,010), but Park
        Geun-hye had more unclassified ballots (1,447 to 1,134). K = 1.374.
      </P>

      <H2>6. Step 4 — Tracing the numbers back to the originals</H2>
      <P>
        This is the heart of the competition. You must be able to show where your numbers came
        from.
      </P>
      <ol className="mt-3 list-decimal space-y-3 pl-5 text-neutral-300">
        <li>
          <strong>View the originals in the archive.</strong> Open the original tally-record scans
          for the region in the{' '}
          <A href="https://storage.googleapis.com/k18-archive/index.html">18th-election archive</A>{' '}
          and compare them against the numbers in the file. The 19th, 20th, and 21st archives are
          published the same way.
        </li>
        <li>
          <strong>Query with the data exploration agent.</strong> At{' '}
          <A href="https://app.ohmycodellc.com/kr/agent?lang=en">app.ohmycodellc.com/kr/agent?lang=en</A> you can
          look up district- and precinct-level votes and the location of the original tally sheets.
          Note, however, that an agent answer is a <strong>retrieval record</strong>, not a source.
          Cite the original (Guide rule 3.7).
        </li>
        <li>
          <strong>If you find a discrepancy, record it.</strong> Finding a place where the original
          and the file differ is not a deduction; it is analysis. A correction documented with a
          citation to the original earns credit.
        </li>
      </ol>
      <P>
        The verification-method section of your entry should include at least: the files and
        versions used, the results of the totals check, the scope of the sample checked against
        originals, and how discrepancies were handled.
      </P>

      <H2>7. Step 5 — Extending to the 19th election, and how the 21st differs</H2>
      <P>Apply the same code to the 19th-election file:</P>
      <Code>{`d19 = pd.read_csv('nec19_classifier_district.csv')
cm19, ch19 = d19['C문'].sum(), d19['C홍'].sum()   # classified: Moon 12,875,595 / Hong Jun-pyo 7,416,023
um19, uh19 = d19['U문'].sum(), d19['U홍'].sum()   # unclassified: Moon 428,522 / Hong 396,454
print((um19/uh19) / (cm19/ch19))                   # 0.623`}</Code>
      <P>
        With Moon Jae-in as the reference candidate, the 19th election gives K = 0.623 — the
        direction is reversed. The unclassified rates are 3.22% for Moon and 5.07% for Hong
        Jun-pyo. Always state <strong>which candidate you took as the reference</strong>. Switching
        the reference turns K into its reciprocal.
      </P>
      <P>
        One caution: the totals in the 19th-election file (T문 13,304,117 for Moon) cover only the
        portion counted by classifier, and differ from the official vote counts, which include the
        hand-counted portion. Compare against official figures without checking the file&apos;s
        scope and you will wrongly report a &ldquo;discrepancy.&rdquo; Checking scope is part of
        verification.
      </P>
      <P>
        The 21st election (2025) has a different structure. No separate unclassified tally is
        published, so a K-value in the 18th/19th style cannot be computed directly. Instead,{' '}
        <code>k21_precinct_classified_recheck.csv</code> gives classified / final / recheck votes
        by precinct, which lets you ask a different question: &ldquo;the gap between the classified
        result and the final confirmed result.&rdquo; How to handle that difference is a good
        starting point for Topic 2 (comparing counting patterns across elections).
      </P>

      <H2>8. From tutorial to entry</H2>
      <P>
        If you have followed along this far, you already have the skeleton of an entry. Extend it
        in one of these directions:
      </P>
      <UL>
        <li>
          <strong>Topic 1 (classifier operations and the K-value):</strong> how K relates to region,
          age composition, and unclassified rates; comparing the 18th and 19th patterns; sensitivity
          of K to the aggregation method.
        </li>
        <li>
          <strong>Topic 2 (comparing counting patterns):</strong> how classifier operations and
          reporting changed from the 18th to the 21st election; the distribution of
          classified-versus-final gaps in the 21st recheck data.
        </li>
        <li>
          <strong>Topic 3 (visualization and dashboards):</strong> an interactive result where
          readers can trace every figure back to the original tally sheet. As in the Jongno-gu
          example in this tutorial, showing the &ldquo;number → original&rdquo; path on screen is
          the key.
        </li>
        <li>
          <strong>Open topic:</strong> questions beyond these three are welcome.
        </li>
      </UL>
      <P>
        Judging weights: verification rigor 40%, analytical insight 30%, reproducibility and clarity
        20%, presentation 10%. Rather than a flashy model,{' '}
        <strong>an analysis in which every single number traces back to an original</strong> earns
        the high scores.
      </P>

      <h3 className="mt-8 text-lg font-bold">Pre-submission checklist</h3>
      <ul className="mt-3 space-y-2 text-neutral-300">
        <li>☐ A public link (GitHub repository or public dashboard) — private entries are excluded from judging</li>
        <li>☐ Sources and aggregation methods stated for every figure</li>
        <li>☐ Verification-method section written (totals check, scope of original checks, discrepancy handling)</li>
        <li>☐ Neutrality rules checked — officially published figures only, no recommendations or evaluations of candidates, parties, or policies</li>
        <li>☐ If you used AI tools, disclose that use, and cite originals rather than AI output as sources</li>
        <li>
          ☐ Entry form submitted:{' '}
          <A href="https://forms.gle/97UHnHhM1gMDAuQH8">forms.gle/97UHnHhM1gMDAuQH8</A> (resubmission
          before the deadline is allowed; the latest version counts)
        </li>
      </ul>
      <P>
        Questions: <A href="mailto:tcgyver@jnctv.com">tcgyver@jnctv.com</A>
      </P>

      <p className="mt-10 border-t border-white/10 pt-4 text-sm text-neutral-400">
        The figures in this tutorial were computed directly from the public repository&apos;s{' '}
        <code>corrected_data</code> files on December 12, 2026. If the files are updated, the
        numbers may change, so please record the date or commit of the files you used in your
        entry.
      </p>
    </>
  );
}

export default async function CompetitionTutorialPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const lang = langFrom(await searchParams);
  const other: Lang = lang === 'ko' ? 'en' : 'ko';
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100" lang={lang}>
      <div className="mx-auto max-w-3xl px-4 py-8">
        <CountrySwitch lang={lang} active="kr" />

        <a href={`/kr/competition?lang=${lang}`} className="text-sm text-blue-300 hover:underline">
          ← {lang === 'ko' ? '컴피티션 안내로' : 'Back to the competition page'}
        </a>

        <div className="mt-4 flex items-center gap-2">
          <span className="rounded bg-amber-400/15 px-2 py-1 text-xs font-medium text-amber-300">
            {lang === 'ko' ? '스타터 튜토리얼' : 'Starter tutorial'}
          </span>
          <a
            href={`/kr/competition/tutorial?lang=${other}`}
            className="ml-auto rounded border border-white/15 px-3 py-1 text-xs text-neutral-200 hover:bg-white/10"
          >
            {lang === 'ko' ? 'English' : '한국어'}
          </a>
        </div>

        <h1 className="mt-3 text-3xl font-bold leading-snug">
          {lang === 'ko' ? 'K값, 직접 계산해보기' : 'Compute the K-value yourself'}
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          {lang === 'ko'
            ? '18–21대 대선 데이터 분석 컴피티션 참가자용 · 주최 OhMyCode LLC (Electoral Insights Hub) · 후원 JNC TV · 접수 마감 2026년 12월 31일'
            : 'For participants in the 18th–21st Presidential Election Data Analysis Competition · Organizer: OhMyCode LLC (Electoral Insights Hub) · Sponsor: JNC TV · Submission deadline: December 31, 2026'}
        </p>

        {lang === 'ko' ? <KoreanBody /> : <EnglishBody />}
      </div>
    </div>
  );
}
