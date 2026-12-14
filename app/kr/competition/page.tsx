// Data analysis competition announcement (entries open, rules published):
// analyzing the 18th–21st Korean presidential election data from the same
// public materials and verifying every figure against the originals.
// Deadline (Dec 31, 2026) and winners announcement (Jan 15, 2027) are
// confirmed; the Participant Guide at /kr/competition/guide is the official
// rules (approved 2026-11-03). Entries are accepted via the Google Form
// linked in the Apply box. Project Boo is NOT named as a co-host: the
// co-host proposal was drafted but never sent, so the organizer is
// OhMyCode LLC only. Sponsor: JNCTV (added 2026-11-03); sponsor logo
// (public/jnctv-logo.png) links to https://jnctv.com/ (added 2026-11-03).

import type { Metadata } from 'next';
import CountrySwitch from '../../components/CountrySwitch';
import type { Lang } from '../../us/lib/i18n';

type SearchParams = { lang?: string };

const TITLE: Record<Lang, string> = {
  ko: '18–21대 대선 데이터 분석 컴피티션 — Electoral Insights Hub',
  en: '18th–21st Presidential Election Data Analysis Competition — Electoral Insights Hub',
};
const DESCRIPTION: Record<Lang, string> = {
  ko: '18대(2012)–21대(2025) 대통령선거 데이터를 같은 공개 자료로 분석하고 원본으로 검증하는 데이터 분석 컴피티션. 상금 1등 $1,000 + 2~3등 Hub Contributor 6개월(클라우드·Gemini·Antigravity Pro). 접수 중.',
  en: 'A data analysis competition over the 18th (2012)–21st (2025) Korean presidential election data: analyze from the same public materials and verify every figure against the originals. Prizes: $1,000 (first place) + Hub Contributor for 6 months for 2nd–3rd place (cloud, Gemini, Antigravity Pro). Accepting entries.',
};

const S = {
  back: { ko: '한국 선거 섹션으로', en: 'Back to the Korea section' },
  status: { ko: '접수 중', en: 'Accepting entries' },
  heading: {
    ko: '18–21대 대선 데이터 분석 컴피티션',
    en: '18th–21st Presidential Election Data Analysis Competition',
  },
  theme: {
    ko: '주장이 아니라 원본으로 확인하는 선거 데이터 분석',
    en: 'Verify with the originals, not with claims',
  },
  intro: {
    ko: '선거 데이터를 전면 공개하고, 누구나 같은 자료로 분석하고 검증하게 하는 일. 그 첫 사업으로 18대부터 21대까지의 대통령선거 데이터를 대상으로 한 데이터 분석 컴피티션을 개최합니다. 접수 중입니다.',
    en: 'Publish election data in full, so that anyone can analyze and verify from the same materials. As a first project, we are holding a data analysis competition over the presidential election data from the 18th through the 21st elections. Entries are open now.',
  },
  backgroundHeading: { ko: '배경', en: 'Background' },
  backgroundBody: {
    ko: '이 구상의 출발점은 2017년 프로젝트부 아카이브에 실린 K값 설명 글입니다. K는 투표지분류기가 가려낸 분류표와 미분류표에서 두 후보의 득표 비율을 비교하는 척도입니다. K = (미분류표에서 당선자 / 경쟁자) ÷ (분류표에서 당선자 / 경쟁자)로 정의되며, K = 1이면 두 후보의 미분류율이 같다는 뜻입니다. 2017년 글은 18대 대선의 K값이 1.5로 나타났다고 설명합니다. 이 글의 해석이 아니라, 원본 자료로 직접 계산하고 검증하는 것이 이번 컴피티션의 주제입니다.',
    en: 'The starting point is the 2017 K-value explainer published in the Project Boo archive. K compares the two leading candidates’ vote ratios between ballots the sorter classified and ballots it set aside: K = (winner / runner-up among unclassified ballots) ÷ (winner / runner-up among classified ballots). K = 1 means the two candidates’ unclassified rates are equal. The 2017 post reports the 18th-election K value as 1.5. The competition is not about that post’s interpretation — it is about computing and verifying from the original records yourself.',
  },
  backgroundOriginalLink: {
    ko: '원문 (PDF)',
    en: 'Original document (PDF)',
  },
  backgroundMirrorLink: {
    ko: '미러 문서',
    en: 'Mirror document',
  },
  dataHeading: { ko: '대상 데이터', en: 'The data' },
  dataIntro: {
    ko: '네 번의 대선 기록이 전부 공개되어 있습니다. 개표상황표 원본과 공식 투표구 결과를 누구나 내려받아 대조할 수 있습니다.',
    en: 'The records of all four elections are published in full. Anyone can download the original tally sheets and the official precinct results and check one against the other.',
  },
  topicsHeading: { ko: '주제', en: 'Topics' },
  prizesHeading: { ko: '상금', en: 'Prizes' },
  resourcesHeading: { ko: '자료', en: 'Resources' },
  resourcesIntro: {
    ko: '출발점으로 삼을 수 있는 자료입니다. 뉴스타파가 18·19대 대선 투표지분류기 운영 결과 데이터를 공개해 두었습니다.',
    en: 'Materials to start from. Newstapa has published the 18th/19th ballot-sorter operation-result data.',
  },
  scheduleHeading: { ko: '일정 · 참가 · 심사', en: 'Schedule · eligibility · judging' },
  scheduleBody: {
    ko: '접수 중입니다. 참가 신청 폼으로 제출하며, 마감은 2026년 12월 31일, 결과 발표는 2027년 1월 15일입니다. 참가 자격, 제출 방식, 심사 기준은 참가자 가이드(공식 규칙)에 공지되어 있습니다.',
    en: 'Entries are open now via the entry form. Submission deadline is December 31, 2026, and winners will be announced January 15, 2027. Eligibility, submission method, and judging criteria are published in the Participant Guide (official rules).',
  },
  judgesHeading: { ko: '심사위원', en: 'Judging panel' },
  judgesBody: {
    ko: '온라인 심사위원으로 강세진 연구위원(새로운 사회를 여는 연구원)과 피에르-제롬 베르주롱(Pierre-Jérôme Bergeron) 데이터 사이언스 컨설턴트가 참여합니다. 심사 기준표와 출품작을 미리 공유받아 온라인으로 심사합니다. 심사위원단은 주최 측과 초빙 전문가로 구성되며, 추가 위원은 확정되는 대로 공지합니다.',
    en: 'Sejin Kang, Research Fellow at the Saesayon Institute for New Society, and Pierre-Jérôme Bergeron, Data Science Consultant, serve as online judges. They will receive the judging rubric and the entries in advance and judge online. The panel is the organizer plus invited experts; additional judges will be announced as confirmed.',
  },
  roadmapHeading: { ko: '로드맵', en: 'Roadmap' },
  roadmapIntro: {
    ko: '규칙이 공지되었고 접수 중입니다. 접수 마감(2026년 12월 31일)과 결과 발표(2027년 1월 15일)는 확정되었습니다.',
    en: 'Rules are published and entries are open. Submission deadline (December 31, 2026) and winners announcement (January 15, 2027) are confirmed.',
  },
  roadmapNow: { ko: '진행 중', en: 'In progress' },
  roadmapDone: { ko: '완료', en: 'Done' },
  roadmapTbd: { ko: '추후 공지', en: 'TBD' },
  applyHeading: { ko: '참가 신청 — 접수 중', en: 'Apply — entries open' },
  applyBody: {
    ko: '참가 신청 폼으로 결과물을 제출합니다. 마감: 2026년 12월 31일, 결과 발표: 2027년 1월 15일.',
    en: 'Submit your entry via the entry form. Deadline: December 31, 2026. Winners announced January 15, 2027.',
  },
  applyButton: { ko: '참가 신청 폼 열기 →', en: 'Open the entry form →' },
  guideLink: { ko: '참가자 가이드 (공식 규칙) →', en: 'Participant Guide (official rules) →' },
  tutorialLink: {
    ko: '스타터 튜토리얼 — K값 직접 계산해보기 →',
    en: 'Starter tutorial — compute the K-value yourself →',
  },
  organizerHeading: { ko: '주최', en: 'Organizer' },
  organizerBody: {
    ko: 'Electoral Insights Hub (OhMyCode LLC). 협력 기관은 추후 공지합니다.',
    en: 'Electoral Insights Hub (OhMyCode LLC). Partner organizations will be announced later.',
  },
  sponsor: { ko: '후원:', en: 'Sponsor:' },
  neutrality: {
    ko: '비당파적 원칙: 이 컴피티션은 공식 발표 수치만을 다룹니다. 후보·정당·정책에 대한 추천이나 평가는 심사 대상이 아닙니다.',
    en: 'Non-partisan rule: this competition deals only with officially published figures. Recommendations or evaluations of candidates, parties, or policies are not part of the judging.',
  },
} as const;

type Key = keyof typeof S;
const tr = (lang: Lang, k: Key) => S[k][lang];

// Kept outside S: the S/tr pattern only types plain strings, and these two
// are string arrays.
const TOPICS: Record<Lang, string[]> = {
  ko: [
    '투표지분류기 운영과 K값 분석 — 18·19대 분류기 운영 결과와 미분류표 패턴',
    '선거 간 개표 패턴 비교 — 18대에서 21대까지, 무엇이 달라졌는가',
    '시각화와 대시보드 — 누구나 원본으로 확인할 수 있는 분석 결과물',
  ],
  en: [
    'Ballot-sorter operation and K-value analysis — 18th/19th sorter results and unclassified-ballot patterns',
    'Cross-election counting patterns — what changed from the 18th to the 21st election',
    'Visualization and dashboards — results anyone can check against the originals',
  ],
};
const PRIZES: Record<Lang, string[]> = {
  ko: ['현금 상금: $1,000 (1등)', 'Hub Contributor 6개월 (2~3등): 샌드박스 클라우드 크레딧 1인 $100 + Google AI Pro 6개월 + 수상작 Hub 게재'],
  en: ['Cash prize: $1,000 (first place)', 'Hub Contributor for 6 months (2nd–3rd place): sandbox cloud credits ($100 cap each) + Google AI Pro for 6 months + winning work published on the Hub'],
};

// Roadmap phases in order. Deadline (Dec 31, 2026) and winners
// announcement (Jan 15, 2027) are confirmed (HK 2026-11-03); rules were
// published 2026-11-03 (Participant Guide) and entries are open.
// Phases 1–2 are done (HK 2026-12-01); phase 3 (entries open) is the
// current one; phases 4–6 carry their dates.
type RoadmapPhase = {
  title: { ko: string; en: string };
  desc: { ko: string; en: string };
  now: boolean;
  done?: boolean;
  date?: { ko: string; en: string };
};
const ROADMAP: RoadmapPhase[] = [
  {
    title: { ko: '1. 준비 단계', en: '1. Preparation' },
    desc: {
      ko: '컴피티션 안내 페이지 공개, 18–21대 아카이브 전면 공개, 주제와 상금 발표.',
      en: 'Announcement page live, 18th–21st archives published in full, topics and prizes announced.',
    },
    now: false,
    done: true,
  },
  {
    title: { ko: '2. 참가 안내 공지', en: '2. Rules announcement' },
    desc: {
      ko: '참가자 가이드(공식 규칙) 공지 완료 — 참가 자격, 제출 방식, 심사 기준, 상금 배분 포함.',
      en: 'Participant Guide (official rules) published — eligibility, submission method, judging criteria, and prize split included.',
    },
    now: false,
    done: true,
  },
  {
    title: { ko: '3. 접수 시작', en: '3. Entries open' },
    desc: {
      ko: '접수 중입니다. 참가 신청 폼으로 제출합니다. 규칙은 참가자 가이드를 확인하세요.',
      en: 'Entries are open now via the entry form. See the Participant Guide for the rules.',
    },
    now: true,
  },
  {
    title: { ko: '4. 제출 마감', en: '4. Submission deadline' },
    desc: {
      ko: '분석 결과물 제출 마감.',
      en: 'Deadline for submitting analysis entries.',
    },
    now: false,
    date: { ko: '2026년 12월 31일(목)', en: 'Dec 31, 2026 (Thu)' },
  },
  {
    title: { ko: '5. 심사', en: '5. Judging' },
    desc: {
      ko: '원본 대조 검증과 심사 기준에 따른 평가.',
      en: 'Verification against the originals and evaluation by the judging criteria.',
    },
    now: false,
    date: { ko: '2027년 1월 초', en: 'Early Jan 2027' },
  },
  {
    title: { ko: '6. 결과 발표 및 시상', en: '6. Winners announced' },
    desc: {
      ko: '수상작 발표, 현금 $1,000 및 Hub Contributor 6개월(2~3등) 시상.',
      en: 'Winning entries announced; $1,000 cash and Hub Contributor for 6 months (2nd–3rd place) awarded.',
    },
    now: false,
    date: { ko: '2027년 1월 15일(금)', en: 'Jan 15, 2027 (Fri)' },
  },
];

const ARCHIVES: { term: { ko: string; en: string }; desc: { ko: string; en: string }; url: string }[] = [
  {
    term: { ko: '18대 (2012)', en: '18th (2012)' },
    desc: {
      ko: '분류 결과와 미분류표 K값 · 251개 구 · 공식 투표구 결과 17,871행 · 개표 원본 스캔 73,363장',
      en: 'Sorter results and the unclassified-ballot K value · 251 districts · 17,871 official precinct rows · 73,363 original scans',
    },
    url: 'https://storage.googleapis.com/k18-archive/index.html',
  },
  {
    term: { ko: '19대 (2017)', en: '19th (2017)' },
    desc: {
      ko: '투표지분류기 기록 · 개표단위 13,949곳 · 공식 투표구 결과 22,214행',
      en: 'Ballot-sorter records · 13,949 counting units · 22,214 official precinct rows',
    },
    url: 'https://storage.googleapis.com/k19-archive/index.html',
  },
  {
    term: { ko: '20대 (2022)', en: '20th (2022)' },
    desc: {
      ko: '개표상황표 원본 17,377장 · 공식 투표구 결과 22,752행',
      en: '17,377 original tally sheets · 22,752 official precinct rows',
    },
    url: 'https://storage.googleapis.com/k20-tally-archive/index.html',
  },
  {
    term: { ko: '21대 (2025)', en: '21st (2025)' },
    desc: {
      ko: '개표상황표 원본 18,949장 · 공식 투표구 결과 22,685행',
      en: '18,949 original tally sheets · 22,685 official precinct rows',
    },
    url: 'https://storage.googleapis.com/k21-tally-archive/index.html',
  },
];

const RESOURCES: { label: { ko: string; en: string }; url: string }[] = [
  {
    label: { ko: '대시보드 — 21대 대선 비교 뷰', en: 'Dashboard — 21st election compare view' },
    url: 'https://k18to21-election2.vercel.app/?view=compare&election=21st',
  },
  {
    label: { ko: '전체 코드 (GitHub 공개)', en: 'Full code (public on GitHub)' },
    url: 'https://github.com/sechan9999/K18to21Election2',
  },
  {
    label: {
      ko: '뉴스타파 데이터 포털 — 18·19대 대선 투표지분류기 운영 결과',
      en: 'Newstapa data portal — 18th/19th ballot-sorter operation results',
    },
    url: 'https://data.newstapa.org/datasets/18-19대-대선-투표지-분류기-운영결과',
  },
  {
    label: { ko: '18대, 19대 대선 데이터 & 분석 자료 공개', en: '18대, 19대 대선 데이터 & 분석 자료 공개' },
    url: 'https://www.newstapa.org/article/CSoI4',
  },
  {
    label: { ko: '더플랜인가 노플랜인가...개표부정 의혹 집중 해부', en: '더플랜인가 노플랜인가...개표부정 의혹 집중 해부' },
    url: 'https://www.newstapa.org/article/6DFfH',
  },
  {
    label: { ko: '19대 대선 문-홍 K값은 1.6...정규분포', en: '19대 대선 문-홍 K값은 1.6...정규분포' },
    url: 'https://www.newstapa.org/article/waaaZ',
  },
];

function langFrom(params: SearchParams): Lang {
  return params.lang === 'en' ? 'en' : 'ko';
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const lang = langFrom(await searchParams);
  const canonical =
    lang === 'ko'
      ? 'https://app.ohmycodellc.com/kr/competition'
      : 'https://app.ohmycodellc.com/en/competition';
  return {
    metadataBase: new URL('https://app.ohmycodellc.com'),
    title: TITLE[lang],
    description: DESCRIPTION[lang],
    alternates: {
      canonical,
      languages: {
        ko: 'https://app.ohmycodellc.com/kr/competition',
        en: 'https://app.ohmycodellc.com/en/competition',
      },
    },
    openGraph: {
      title: TITLE[lang],
      description: DESCRIPTION[lang],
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
      title: TITLE[lang],
      description: DESCRIPTION[lang],
      images: ['/og/competition.png'],
    },
  };
}

export default async function CompetitionPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const lang = langFrom(await searchParams);
  const other: Lang = lang === 'ko' ? 'en' : 'ko';
  // Structured data for the competition (no JSON-LD existed before
  // 2026-12-08): lets search engines show it as an event with dates,
  // organizer and sponsor. Entries opened 2026-11-03, close 2026-12-31.
  const eventJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: TITLE[lang],
    description: DESCRIPTION[lang],
    startDate: '2026-11-03',
    endDate: '2026-12-31',
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    location: {
      '@type': 'VirtualLocation',
      url:
        lang === 'ko'
          ? 'https://app.ohmycodellc.com/kr/competition'
          : 'https://app.ohmycodellc.com/en/competition',
    },
    organizer: {
      '@type': 'Organization',
      name: 'OhMyCode LLC',
      url: 'https://ohmycodellc.com/',
    },
    sponsor: {
      '@type': 'Organization',
      name: 'JNC TV',
      url: 'https://jnctv.com/',
    },
  };
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd) }}
      />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <CountrySwitch lang={lang} active="kr" />

        <a href={`/kr?lang=${lang}`} className="text-sm text-blue-300 hover:underline">
          ← {tr(lang, 'back')}
        </a>

        <div className="mt-4 flex items-center gap-2">
          <span className="rounded bg-amber-400/15 px-2 py-1 text-xs font-medium text-amber-300">
            {tr(lang, 'status')}
          </span>
          <a
            href={`/kr/competition?lang=${other}`}
            className="ml-auto rounded border border-white/15 px-3 py-1 text-xs text-neutral-200 hover:bg-white/10"
          >
            {lang === 'ko' ? 'English' : '한국어'}
          </a>
        </div>

        <h1 className="mt-3 text-3xl font-bold leading-snug">{tr(lang, 'heading')}</h1>
        <p className="mt-2 text-lg font-medium text-amber-300">{tr(lang, 'theme')}</p>
        <p className="mt-3 leading-relaxed text-neutral-300">{tr(lang, 'intro')}</p>

        <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4">
          <div className="font-semibold">{tr(lang, 'applyHeading')}</div>
          <p className="mt-1 text-sm text-neutral-300">{tr(lang, 'applyBody')}</p>
          <a
            href="https://forms.gle/97UHnHhM1gMDAuQH8"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-amber-300"
          >
            {tr(lang, 'applyButton')}
          </a>
          <a
            href={`/kr/competition/guide?lang=${lang}`}
            className="mt-3 ml-3 inline-block text-sm font-medium text-blue-300 hover:underline"
          >
            {tr(lang, 'guideLink')}
          </a>
          <a
            href={`/kr/competition/tutorial?lang=${lang}`}
            className="mt-3 ml-3 inline-block text-sm font-medium text-blue-300 hover:underline"
          >
            {tr(lang, 'tutorialLink')}
          </a>
        </div>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'backgroundHeading')}</h2>
        <p className="mt-2 leading-relaxed text-neutral-300">{tr(lang, 'backgroundBody')}</p>
        <a
          href="https://storage.googleapis.com/k18-archive/documents/153768-k-value-explanation-original.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-sm font-medium text-blue-300 hover:underline"
        >
          {tr(lang, 'backgroundOriginalLink')} →
        </a>
        <a
          href="https://storage.googleapis.com/k18-archive/documents/153768-k-value-explanation.html"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 ml-4 inline-block text-sm font-medium text-blue-300 hover:underline"
        >
          {tr(lang, 'backgroundMirrorLink')} →
        </a>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'dataHeading')}</h2>
        <p className="mt-2 text-sm text-neutral-400">{tr(lang, 'dataIntro')}</p>
        <div className="mt-4 space-y-3">
          {ARCHIVES.map((a) => (
            <a
              key={a.url}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10"
            >
              <div className="font-semibold">{a.term[lang]}</div>
              <div className="mt-1 text-sm text-neutral-400">{a.desc[lang]}</div>
            </a>
          ))}
        </div>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'topicsHeading')}</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-neutral-300">
          {TOPICS[lang].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'prizesHeading')}</h2>
        <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4">
          <ul className="list-disc space-y-1 pl-5 text-neutral-200">
            {PRIZES[lang].map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'resourcesHeading')}</h2>
        <p className="mt-2 text-sm text-neutral-400">{tr(lang, 'resourcesIntro')}</p>
        <ul className="mt-3 space-y-2">
          {RESOURCES.map((r) => (
            <li key={r.url}>
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-blue-300 hover:underline"
              >
                {r.label[lang]} →
              </a>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'scheduleHeading')}</h2>
        <p className="mt-2 leading-relaxed text-neutral-300">{tr(lang, 'scheduleBody')}</p>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'judgesHeading')}</h2>
        <p className="mt-2 leading-relaxed text-neutral-300">{tr(lang, 'judgesBody')}</p>
        <p className="mt-2 text-sm leading-relaxed">
          <a
            href={
              lang === 'ko'
                ? '/kr/competition/kang-sejin'
                : '/en/competition/kang-sejin'
            }
            className="font-medium text-blue-300 hover:underline"
          >
            {lang === 'ko'
              ? '강세진 연구위원, 「The Plan : 민주주의 깨트리기」(새사연 이슈진단 160호, 2017) — 원문 재게시 →'
              : 'Sejin Kang, Research Fellow, “The Plan : 민주주의 깨트리기” (Saesayon Issue Briefing 160, 2017) — republished →'}
          </a>
        </p>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'roadmapHeading')}</h2>
        <p className="mt-2 text-sm text-neutral-400">{tr(lang, 'roadmapIntro')}</p>
        <ol className="mt-4 space-y-0">
          {ROADMAP.map((ph) => (
            <li key={ph.title[lang]} className="relative border-l-2 border-white/15 pb-5 pl-5 last:pb-0">
              <span className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-amber-300" />
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{ph.title[lang]}</span>
                <span
                  className={
                    ph.now || ph.date
                      ? 'rounded bg-amber-400/15 px-2 py-0.5 text-xs font-medium text-amber-300'
                      : 'rounded bg-white/10 px-2 py-0.5 text-xs text-neutral-400'
                  }
                >
                  {ph.done
                    ? tr(lang, 'roadmapDone')
                    : ph.now
                      ? tr(lang, 'roadmapNow')
                      : ph.date
                        ? ph.date[lang]
                        : tr(lang, 'roadmapTbd')}
                </span>
              </div>
              <p className="mt-1 text-sm text-neutral-400">{ph.desc[lang]}</p>
            </li>
          ))}
        </ol>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'organizerHeading')}</h2>
        <p className="mt-2 leading-relaxed text-neutral-300">{tr(lang, 'organizerBody')}</p>
        <p className="mt-2 flex items-center gap-2 leading-relaxed text-neutral-300">
          {tr(lang, 'sponsor')}
          <a
            href="https://jnctv.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-blue-300 hover:underline"
          >
            JNC TV
          </a>
          <a href="https://jnctv.com/" target="_blank" rel="noopener noreferrer">
            <img src="/jnctv-logo.png" alt="JNC TV" className="h-8 w-auto" />
          </a>
        </p>

        <p className="mt-10 border-t border-white/10 pt-4 text-xs leading-relaxed text-neutral-500">
          {tr(lang, 'neutrality')}
        </p>
      </div>
    </div>
  );
}
