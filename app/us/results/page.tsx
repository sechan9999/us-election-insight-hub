// Standalone final-results page: the same FinalResults section as on /us,
// readable without the forecast board around it. Reads ?lang= at request time.
import type { Metadata } from 'next';
import FinalResults from '../components/FinalResults';
import { t, type Lang } from '../lib/i18n';

type SearchParams = { lang?: string };

// Final-run forecast values (run us-fc-2026-11-03-3b8986e3), identical to the
// live simulation output on /us.
const FORECAST = {
  senateExpected: 51.2,
  senateLo: 47,
  senateHi: 54,
  houseExpected: 240.6,
  houseLo: 224,
  houseHi: 258,
};

const TITLES: Record<Lang, string> = {
  ko: 'US Election Insights Hub — 2026 중간선거 최종 결과',
  en: 'US Election Insights Hub — 2026 Midterm Final Results',
};
const DESCRIPTIONS: Record<Lang, string> = {
  ko: '2026 미국 중간선거 최종 결과: 상원 56 대 44, 하원 최소 259석, 주지사 30 대 20. 선거 전 예측과 실제 결과 비교 포함.',
  en: '2026 US midterm final results: Senate 56–44, House at least 259, governors 30–20, with the pre-election forecast scored against the outcome.',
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

export default async function USResultsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const lang = langFrom(params);
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100" lang={lang}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="text-sm">
          <a className="text-blue-300 underline" href={lang === 'ko' ? '/us' : '/us?lang=en'}>
            {t(lang, 'finalBackLink')}
          </a>
        </p>
        <FinalResults lang={lang} forecast={FORECAST} standalone />
      </div>
    </div>
  );
}
