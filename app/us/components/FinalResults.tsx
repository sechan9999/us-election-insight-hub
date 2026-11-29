// Final called results of the 2026 midterms (as of Nov 28, 2026) plus the
// pre-election forecast scored against them. Pure presentational component:
// the forecast numbers come in as props so the /us board can pass the live
// simulation output and the standalone /us/results page can pass the fixed
// final-run values (identical: Senate 51.2, band 47–54; House 240.6, 224–258).

import { t, type Lang } from '../lib/i18n';

export interface ForecastVsActual {
  senateExpected: number;
  senateLo: number;
  senateHi: number;
  houseExpected: number;
  houseLo: number;
  houseHi: number;
}

const AP_HUB = 'https://apnews.com/projects/elections-2026';
const NYT_POLITICS = 'https://www.nytimes.com/section/politics';
const AK_OFFICIAL = 'https://www.elections.alaska.gov/enr/26GENR/results/ElectionSummaryReportRPT.pdf';
const MULTISTATE_GOV = 'https://www.multistate.us/resources/governors-2026-state-election-results';

export default function FinalResults({ lang, forecast, standalone }: { lang: Lang; forecast: ForecastVsActual; standalone?: boolean }) {
  const resultsHref = `/us/results${lang === 'en' ? '?lang=en' : ''}`;
  return (
    <section className="mt-6 rounded-xl border border-white/10 bg-white/5 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold">{t(lang, 'finalTitle')}</h2>
        <span className="text-sm text-neutral-400">{t(lang, 'finalAsOf')}</span>
      </div>
      <p className="mt-1 text-sm text-neutral-400">{t(lang, 'finalNote')}</p>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-black/20 p-4">
          <div className="text-sm text-neutral-400">{t(lang, 'finalSenateLabel')}</div>
          <div className="mt-1 text-3xl font-bold">
            <span className="text-blue-400">56</span>
            <span className="text-neutral-500"> – </span>
            <span className="text-rose-400">44</span>
          </div>
          <p className="mt-2 text-sm text-neutral-300">{t(lang, 'finalSenateSub')}</p>
          <p className="mt-2 text-xs text-neutral-400">{t(lang, 'finalSenateFlips')}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 p-4">
          <div className="text-sm text-neutral-400">
            {t(lang, 'finalHouseLabel')} <span className="text-xs text-neutral-500">({t(lang, 'finalMin')})</span>
          </div>
          <div className="mt-1 text-3xl font-bold">
            <span className="text-blue-400">259</span>
            <span className="text-neutral-500"> – </span>
            <span className="text-rose-400">173</span>
          </div>
          <p className="mt-2 text-sm text-neutral-300">{t(lang, 'finalHouseSub')}</p>
          <p className="mt-2 text-xs text-neutral-400">{t(lang, 'finalHouseTN')}</p>
          <p className="mt-2 text-xs text-neutral-400">{t(lang, 'finalHouseUncalled')}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 p-4">
          <div className="text-sm text-neutral-400">{t(lang, 'finalGovLabel')}</div>
          <div className="mt-1 text-3xl font-bold">
            <span className="text-blue-400">30</span>
            <span className="text-neutral-500"> – </span>
            <span className="text-rose-400">20</span>
          </div>
          <p className="mt-2 text-sm text-neutral-300">{t(lang, 'finalGovSub')}</p>
          <p className="mt-2 text-xs text-neutral-400">{t(lang, 'finalGovFlips')}</p>
        </div>
      </div>

      <h3 className="mt-6 text-lg font-semibold">{t(lang, 'finalVsTitle')}</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-neutral-400">
              <th className="py-2 pr-4">{t(lang, 'finalSenateLabel')}</th>
              <th className="py-2 pr-4">{t(lang, 'finalVsColForecast')}</th>
              <th className="py-2 pr-4">{t(lang, 'finalVsColActual')}</th>
              <th className="py-2">{t(lang, 'finalVsColVerdict')}</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-white/5">
              <td className="py-2 pr-4 font-medium">{t(lang, 'finalSenateLabel')}</td>
              <td className="py-2 pr-4 font-mono text-neutral-300">
                {forecast.senateExpected.toFixed(1)} ({forecast.senateLo}–{forecast.senateHi})
              </td>
              <td className="py-2 pr-4 font-mono text-blue-300">56</td>
              <td className="py-2 text-amber-300">{t(lang, 'finalVsSenate')}</td>
            </tr>
            <tr className="border-b border-white/5">
              <td className="py-2 pr-4 font-medium">{t(lang, 'finalHouseLabel')}</td>
              <td className="py-2 pr-4 font-mono text-neutral-300">
                {forecast.houseExpected.toFixed(1)} ({forecast.houseLo}–{forecast.houseHi})
              </td>
              <td className="py-2 pr-4 font-mono text-blue-300">
                {t(lang, 'finalMin')} 259
              </td>
              <td className="py-2 text-amber-300">{t(lang, 'finalVsHouse')}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-neutral-400">{t(lang, 'finalVsNote')}</p>

      <p className="mt-3 text-xs text-neutral-500">
        {t(lang, 'finalSources')}{' '}
        <a className="underline" href={AP_HUB} target="_blank" rel="noreferrer">
          AP
        </a>
        {' · '}
        <a className="underline" href={NYT_POLITICS} target="_blank" rel="noreferrer">
          NYT
        </a>
        {' · '}
        <a className="underline" href={AK_OFFICIAL} target="_blank" rel="noreferrer">
          {lang === 'ko' ? '알래스카주 선거국 (공식 결과)' : 'Alaska Division of Elections (official results)'}
        </a>
        {' · '}
        <a className="underline" href={MULTISTATE_GOV} target="_blank" rel="noreferrer">
          MultiState
        </a>
      </p>
      {!standalone && (
        <p className="mt-3 text-sm">
          <a className="text-blue-300 underline" href={resultsHref}>
            {t(lang, 'finalStandalone')}
          </a>
        </p>
      )}
    </section>
  );
}
