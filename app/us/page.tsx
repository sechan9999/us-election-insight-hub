// Server component: reads ?lang= / ?tab= at request time so crawlers and
// no-JS clients see the correct language in the server-rendered HTML.
import type { Metadata } from 'next';
import USHubClient from './USHubClient';
import type { Lang } from './lib/i18n';

type SearchParams = { lang?: string; tab?: string };

const TITLES: Record<Lang, string> = {
  ko: 'US Election Insights Hub — 2026 미국 중간선거 결과',
  en: 'US Election Insights Hub — 2026 US Midterm Results',
};
const DESCRIPTIONS: Record<Lang, string> = {
  ko: '2026 미국 중간선거 결과: 민주당이 상·하원 동시 탈환. 상원 56 대 44(무소속 2명 포함), 하원 최소 259석(AP, 3석 미확정), 주지사 30 대 20. 추적한 상원 13개 경주 전부 확정. 선거 전 예측(40,000회 시뮬레이션)은 기록으로 보관.',
  en: '2026 US midterm results: Democrats won the Senate and House. Senate 56–44 (incl. 2 independents), House at least 259 (AP, 3 uncalled), governors 30–20. All 13 tracked Senate races called. The pre-election forecast (40,000 simulations) is kept as a record.',
};

function langFrom(params: SearchParams): Lang {
  return params.lang === 'en' ? 'en' : 'ko';
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const lang = langFrom(await searchParams);
  return {
    metadataBase: new URL('https://app.ohmycodellc.com'),
    title: TITLES[lang],
    description: DESCRIPTIONS[lang],
    openGraph: {
      title: TITLES[lang],
      description: DESCRIPTIONS[lang],
      type: 'website',
      locale: lang === 'ko' ? 'ko_KR' : 'en_US',
      images: [{ url: '/us/opengraph-image' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: TITLES[lang],
      description: DESCRIPTIONS[lang],
      images: ['/us/opengraph-image'],
    },
  };
}

export default async function USPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const initialLang = langFrom(params);
  const initialTab =
    params.tab === 'messages' || params.tab === 'truth'
      ? 'messages'
      : params.tab === 'georgia'
        ? 'georgia'
        : params.tab === 'paper'
          ? 'paper'
          : params.tab === 'polymarket'
            ? 'polymarket'
            : 'forecast';
  return (
    <>
      <CompetitionBanner lang={initialLang} />
      <USHubClient initialLang={initialLang} initialTab={initialTab} />
    </>
  );
}

// The root landing page (this /us board) is the site's highest-traffic
// page and previously linked nowhere to the competition or the Korean
// data — a banner here funnels that traffic to the open competition.
function CompetitionBanner({ lang }: { lang: Lang }) {
  const href =
    lang === 'ko' ? '/kr/competition?lang=ko' : '/en/competition?lang=en';
  return (
    <div className="bg-neutral-950 px-4 pt-4 text-center">
      <a
        href={href}
        className="inline-block rounded-full border border-amber-400/40 bg-amber-400/10 px-4 py-2 text-sm font-medium text-amber-300 hover:bg-amber-400/20"
      >
        {lang === 'ko'
          ? '🏆 18–21대 대선 데이터 분석 컴피티션 — 접수 중 · 12월 31일 마감 →'
          : '🏆 18th–21st Korean Presidential Election Data Analysis Competition — accepting entries until Dec 31 →'}
      </a>
    </div>
  );
}
