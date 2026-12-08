// Services offered by OhMyCode LLC (Electoral Insights Hub), decided by HK
// on 2026-12-08: the two services to promote are election data analysis
// and the data analysis competition. Bilingual via ?lang=, like the
// competition page; /en/services renders this page forced to English.

import type { Metadata } from 'next';
import CountrySwitch from '../../components/CountrySwitch';
import type { Lang } from '../../us/lib/i18n';

type SearchParams = { lang?: string };

const TITLE: Record<Lang, string> = {
  ko: '서비스 — 선거 데이터 분석 · 데이터 분석 컴피티션 | Electoral Insights Hub',
  en: 'Services — Election Data Analysis · Data Analysis Competition | Electoral Insights Hub',
};
const DESCRIPTION: Record<Lang, string> = {
  ko: 'OhMyCode LLC(Electoral Insights Hub)의 서비스: 18–21대 대선 데이터 분석 — 원본 대조와 재현이 가능한 투표율·득표율·스윙·마진 분석 — 그리고 공개 데이터 분석 컴피티션 개최.',
  en: 'Services from OhMyCode LLC (Electoral Insights Hub): election data analysis over the 18th–21st Korean presidential elections — turnout, vote share, swing and margin, verifiable against the originals and reproducible — and open data analysis competitions.',
};

const S = {
  back: { ko: '한국 선거 섹션으로', en: 'Back to the Korea section' },
  heading: {
    ko: '서비스',
    en: 'Services',
  },
  intro: {
    ko: 'OhMyCode LLC(Electoral Insights Hub)는 선거 데이터를 누구나 원본으로 확인하고 같은 자료로 분석할 수 있게 공개합니다. 그 위에 두 가지 서비스를 제공합니다: 선거 데이터 분석과 데이터 분석 컴피티션입니다.',
    en: 'OhMyCode LLC (Electoral Insights Hub) publishes election data so that anyone can verify it against the originals and analyze from the same materials. On top of that open data we offer two services: election data analysis and data analysis competitions.',
  },
  svc1Title: { ko: '선거 데이터 분석', en: 'Election Data Analysis' },
  svc1Body: {
    ko: '18대(2012)부터 21대(2025)까지 네 번의 한국 대통령선거를 투표구 단위로 분석합니다. 전국 17개 시·도, 개표상황표 원본 36,342쪽과 공식 투표구 결과 85,000행 이상이 바탕입니다. 투표율·득표율·스윙·마진·재검표 지표를 다루며, 모든 수치는 원본 기록과 대조할 수 있고 같은 공개 자료로 재현할 수 있습니다. 비당파적입니다.',
    en: 'Precinct-level analysis of four Korean presidential elections, the 18th (2012) through the 21st (2025). Built on 36,342 pages of original tally sheets and more than 85,000 rows of official precinct results across all 17 provinces. We cover turnout, vote share, swing, margin, and recount indicators; every figure can be checked against the original records and reproduced from the same public materials. Non-partisan.',
  },
  svc1Points: {
    ko: [
      '투표율·득표율·스윙·마진·재검표 분석 (대선별·시도별·투표구별)',
      '모든 수치는 개표상황표 원본과 대조 가능 — 주장이 아니라 원본으로 확인',
      '분석 방법과 소스 코드 공개, 같은 자료로 재현 가능',
    ],
    en: [
      'Turnout, vote share, swing, margin, and recount analysis — by election, province, and precinct',
      'Every figure verifiable against the original tally sheets — verify with the originals, not with claims',
      'Methods and source code public; reproducible from the same materials',
    ],
  },
  svc1Dash: { ko: '대시보드 보기 →', en: 'Open the dashboard →' },
  svc1Agent: { ko: '에이전트에게 묻기 →', en: 'Ask the agent →' },
  svc1About: { ko: '데이터 소개 전문 →', en: 'Read the full data introduction →' },
  svc2Title: { ko: '데이터 분석 컴피티션', en: 'Data Analysis Competition' },
  svc2Body: {
    ko: '18–21대 대선 데이터를 같은 공개 자료로 분석하고 원본으로 검증하는 공개 컴피티션을 개최합니다. 참가자는 누구나 같은 자료로 분석하고, 모든 수치를 원본과 대조합니다. 1등 상금 $1,000, 2~3등은 Hub Contributor 6개월(클라우드·Gemini·Antigravity Pro)입니다. 접수 마감 2026년 12월 31일, 결과 발표 2027년 1월 15일입니다.',
    en: 'We host an open competition to analyze the 18th–21st presidential election data from the same public materials and verify every figure against the originals. First prize is $1,000; 2nd–3rd place receive Hub Contributor for 6 months (cloud, Gemini, Antigravity Pro). Entries close December 31, 2026; winners are announced January 15, 2027.',
  },
  svc2Points: {
    ko: [
      '대상 데이터: 18–21대 대선 원본 기록과 공식 결과 (전부 공개)',
      '심사: 검증 40% · 인사이트 30% · 재현 가능성 20% · 발표 10%',
      '최대 5명 팀 참가 가능, 주최 OhMyCode LLC, 후원 JNC TV',
    ],
    en: [
      'Data: original records and official results for the 18th–21st elections (all public)',
      'Judging: verification 40% · insight 30% · reproducibility 20% · presentation 10%',
      'Teams of up to 5; organizer OhMyCode LLC, sponsor JNC TV',
    ],
  },
  svc2Announce: { ko: '컴피티션 안내 보기 →', en: 'See the competition announcement →' },
  svc2Guide: { ko: '참가자 가이드(공식 규칙) →', en: 'Participant guide (official rules) →' },
  contactHeading: { ko: '문의', en: 'Contact' },
  contactBody: {
    ko: '서비스에 대한 문의는 아래 이메일로 보내주세요.',
    en: 'For questions about these services, please email us.',
  },
} as const;

type Key = keyof typeof S;
const tr = (lang: Lang, k: Key) =>
  k === 'svc1Points' || k === 'svc2Points'
    ? (S[k][lang] as unknown as string[])
    : (S[k][lang] as string);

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
      ? 'https://app.ohmycodellc.com/kr/services'
      : 'https://app.ohmycodellc.com/en/services';
  return {
    metadataBase: new URL('https://app.ohmycodellc.com'),
    title: TITLE[lang],
    description: DESCRIPTION[lang],
    alternates: {
      canonical,
      languages: {
        ko: 'https://app.ohmycodellc.com/kr/services',
        en: 'https://app.ohmycodellc.com/en/services',
      },
    },
    openGraph: {
      title: TITLE[lang],
      description: DESCRIPTION[lang],
      type: 'website',
      locale: lang === 'ko' ? 'ko_KR' : 'en_US',
      url: canonical,
    },
    twitter: {
      card: 'summary',
      title: TITLE[lang],
      description: DESCRIPTION[lang],
    },
  };
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const lang = langFrom(await searchParams);
  const other: Lang = lang === 'ko' ? 'en' : 'ko';
  // Structured data for the two services (no JSON-LD existed for services
  // before 2026-12-08).
  const servicesJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name:
          lang === 'ko'
            ? '선거 데이터 분석'
            : 'Election Data Analysis',
        description: DESCRIPTION[lang],
        provider: {
          '@type': 'Organization',
          name: 'OhMyCode LLC',
          url: 'https://ohmycodellc.com/',
        },
        areaServed: 'KR',
      },
      {
        '@type': 'Service',
        name:
          lang === 'ko'
            ? '데이터 분석 컴피티션'
            : 'Data Analysis Competition',
        description:
          lang === 'ko'
            ? '18–21대 대선 데이터를 같은 공개 자료로 분석하고 원본으로 검증하는 공개 컴피티션.'
            : 'An open competition to analyze the 18th–21st presidential election data from the same public materials and verify every figure against the originals.',
        provider: {
          '@type': 'Organization',
          name: 'OhMyCode LLC',
          url: 'https://ohmycodellc.com/',
        },
        areaServed: 'KR',
      },
    ],
  };
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100" lang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(servicesJsonLd) }}
      />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <CountrySwitch lang={lang} active="kr" />

        <a href={`/kr?lang=${lang}`} className="text-sm text-blue-300 hover:underline">
          ← {tr(lang, 'back')}
        </a>

        <div className="mt-4 flex items-center gap-2">
          <a
            href={`/kr/services?lang=${other}`}
            className="ml-auto rounded border border-white/15 px-3 py-1 text-xs text-neutral-200 hover:bg-white/10"
          >
            {lang === 'ko' ? 'English' : '한국어'}
          </a>
        </div>

        <h1 className="mt-3 text-3xl font-bold leading-snug">{tr(lang, 'heading')}</h1>
        <p className="mt-3 leading-relaxed text-neutral-300">{tr(lang, 'intro')}</p>

        <div className="mt-8 rounded-xl border border-blue-400/30 bg-blue-400/5 p-5">
          <h2 className="text-xl font-bold text-blue-300">{tr(lang, 'svc1Title')}</h2>
          <p className="mt-2 leading-relaxed text-neutral-200">{tr(lang, 'svc1Body')}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-neutral-300">
            {(tr(lang, 'svc1Points') as string[]).map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium">
            <a
              href="https://k18to21-election2.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-300 hover:underline"
            >
              {tr(lang, 'svc1Dash')}
            </a>
            <a href={`/kr/agent?lang=${lang}`} className="text-blue-300 hover:underline">
              {tr(lang, 'svc1Agent')}
            </a>
            <a href={`/kr/about?lang=${lang}`} className="text-blue-300 hover:underline">
              {tr(lang, 'svc1About')}
            </a>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-violet-400/30 bg-violet-400/5 p-5">
          <h2 className="text-xl font-bold text-violet-300">{tr(lang, 'svc2Title')}</h2>
          <p className="mt-2 leading-relaxed text-neutral-200">{tr(lang, 'svc2Body')}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-neutral-300">
            {(tr(lang, 'svc2Points') as string[]).map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium">
            <a href={`/kr/competition?lang=${lang}`} className="text-violet-300 hover:underline">
              {tr(lang, 'svc2Announce')}
            </a>
            <a
              href={`/kr/competition/guide?lang=${lang}`}
              className="text-violet-300 hover:underline"
            >
              {tr(lang, 'svc2Guide')}
            </a>
          </div>
        </div>

        <h2 className="mt-10 text-xl font-bold">{tr(lang, 'contactHeading')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-300">
          {tr(lang, 'contactBody')}{' '}
          <a
            href="mailto:tcgyver@jnctv.com"
            className="font-medium text-blue-300 hover:underline"
          >
            tcgyver@jnctv.com
          </a>
        </p>
      </div>
    </div>
  );
}
