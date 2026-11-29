'use client';

// US Election Insights Hub — forecast board (Nov 3, 2026 midterms).
// Bilingual (ko default, ?lang=en), TV-first, no login.

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  LineChart,
  Line,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { simulateChamber, analyticWinProb, type ChamberResult } from './lib/forecast';
import { FORECAST_HISTORY } from './lib/forecast-history';
import {
  SENATE_BATTLEGROUND,
  SENATE_ALL,
  SENATE_BASELINE,
  HOUSE_SNAPSHOT,
  HOUSE_BASELINE,
  MODEL_NOTES,
  DATA_AS_OF,
  DATA_SOURCE,
  SOURCE_URLS,
} from './lib/seed-data';
import { HOUSE_DISTRICTS } from './lib/house-districts';
import { ELECTION_DAY } from './lib/live';
import LiveTracker from './components/LiveTracker';
import FinalResults from './components/FinalResults';
import { NYT_SIENA_OCT_2026, OTHER_RECENT_POLLS, POLL_SOURCE_URLS, type PollRace } from './lib/polls';
import { forecastRunId } from './lib/run';
import { daysSince } from './lib/schedule';
import MessageTab from './components/MessageTab';
import CountrySwitch from '../components/CountrySwitch';
import GeorgiaTab from './components/GeorgiaTab';
import PaperTab from './components/PaperTab';
import PolymarketTab from './components/PolymarketTab';
import { t, tl, tRating, type Lang } from './lib/i18n';

const TAU_NAT = MODEL_NOTES.tau;
const TAU_REG = MODEL_NOTES.tauReg;
const DEM_BLUE = '#60a5fa';
const REP_RED = '#f87171';
const Z90 = 1.6449;
const SIM_OPTS = { tau: TAU_NAT, tauReg: TAU_REG, sims: MODEL_NOTES.sims, seed: MODEL_NOTES.seed };

type Tab = 'forecast' | 'messages' | 'georgia' | 'paper' | 'polymarket';

const pct = (p: number) => `${(p * 100).toFixed(1)}%`;
const margin = (m: number) => `${m > 0 ? 'D+' : m < 0 ? 'R+' : ''}${Math.abs(m).toFixed(1)}`;

function SeatDistribution({ lang, result, needed }: { lang: Lang; result: ChamberResult; needed: number }) {
  return (
    <div className="mt-3 h-40">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={result.histogram} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
          <ReferenceArea x1={result.seatBand.p10} x2={result.seatBand.p90} fill="#ffffff" fillOpacity={0.06} />
          <XAxis dataKey="seats" stroke="#666" tick={{ fill: '#aaa', fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis stroke="#666" tick={{ fill: '#aaa', fontSize: 11 }} tickFormatter={(v) => `${Math.round(Number(v) * 100)}%`} />
          <Tooltip
            contentStyle={{ background: '#111', border: '1px solid #333' }}
            formatter={(v) => [pct(Number(v)), lang === 'ko' ? '시뮬레이션 비율' : 'Share of sims']}
            labelFormatter={(s) => (lang === 'ko' ? `민주 ${String(s)}석` : `${String(s)} Dem seats`)}
          />
          <ReferenceLine x={needed} stroke="#fbbf24" strokeDasharray="4 4" />
          <Bar dataKey="prob" radius={[3, 3, 0, 0]}>
            {result.histogram.map((d) => (
              <Cell key={d.seats} fill={d.seats >= needed ? DEM_BLUE : REP_RED} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function PollCard({ lang, p, pollster, rcpMargin }: { lang: Lang; p: PollRace; pollster?: string; rcpMargin?: number }) {
  const race = SENATE_BATTLEGROUND.find((r) => r.id === p.id);
  const m = p.demPct - p.repPct;
  const lead = m === 0 ? t(lang, 'pollsTie') : margin(m);
  return (
    <div className={`rounded-lg border p-4 ${pollster ? 'border-dashed border-white/20' : 'border-white/10'} bg-black/20`}>
      <div className="flex items-baseline justify-between gap-2">
        <div className="font-semibold">
          {race ? (lang === 'ko' ? race.stateKo : race.label) : p.id}
          {race && lang === 'ko' && <span className="ml-1 text-xs text-neutral-500">{race.label}</span>}
        </div>
        <span className={`rounded px-2 py-0.5 font-mono text-sm ${m > 0 ? 'bg-blue-400/15 text-blue-300' : m < 0 ? 'bg-rose-400/15 text-rose-300' : 'bg-white/10 text-neutral-200'}`}>
          {lead}
        </span>
      </div>
      {pollster && <div className="mt-1 text-xs text-amber-300/80">{t(lang, 'pollsOther')}: {pollster}</div>}
      {[
        { name: p.dem, v: p.demPct, color: DEM_BLUE, tag: 'D' },
        { name: p.rep, v: p.repPct, color: REP_RED, tag: 'R' },
      ].map((c) => (
        <div key={c.tag} className="mt-3">
          <div className="flex justify-between text-sm">
            <span>
              <span className="mr-1 font-mono text-xs" style={{ color: c.color }}>{c.tag}</span>
              {c.name}
            </span>
            <span className="font-mono">{c.v}%</span>
          </div>
          <div className="mt-1 h-2 rounded bg-white/10" role="presentation">
            <div className="h-2 rounded" style={{ width: `${c.v}%`, background: c.color }} />
          </div>
        </div>
      ))}
      <div className="mt-3 text-xs text-neutral-400">{t(lang, 'pollsSample', { n: p.n.toLocaleString(), moe: p.moe.toFixed(1), dates: p.dates })}</div>
      {rcpMargin !== undefined && (
        <div className="mt-1 text-xs text-neutral-500">{t(lang, 'pollsVsAvg', { avg: margin(rcpMargin) })}</div>
      )}
    </div>
  );
}

export default function USHubClient({ initialLang = 'ko', initialTab = 'forecast' }: { initialLang?: Lang; initialTab?: Tab }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [inputAge, setInputAge] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab);

  useEffect(() => {
    // Countdown and data-age are computed after mount so server and client HTML match.
    const ms = new Date(`${ELECTION_DAY}T00:00:00-05:00`).getTime() - Date.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDaysLeft(Math.max(0, Math.ceil(ms / 86_400_000)));
    setInputAge(daysSince(DATA_AS_OF));
  }, []);

  const switchLang = () => {
    const next: Lang = lang === 'ko' ? 'en' : 'ko';
    setLang(next);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState(null, '', url);
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === 'messages') url.searchParams.set('tab', 'messages');
    else if (next === 'georgia') url.searchParams.set('tab', 'georgia');
    else if (next === 'paper') url.searchParams.set('tab', 'paper');
    else if (next === 'polymarket') url.searchParams.set('tab', 'polymarket');
    else url.searchParams.delete('tab');
    window.history.replaceState(null, '', url);
  };

  const runId = useMemo(() => forecastRunId(), []);
  const senate = useMemo(
    () => simulateChamber(SENATE_ALL, SENATE_BASELINE.safeDemSeats, SENATE_BASELINE.needed, SIM_OPTS),
    [],
  );
  const house = useMemo(
    () => simulateChamber(HOUSE_DISTRICTS, HOUSE_BASELINE.safeDemSeats, HOUSE_BASELINE.needed, SIM_OPTS),
    [],
  );

  const races = useMemo(
    () =>
      [...SENATE_BATTLEGROUND]
        .sort((a, b) => b.demMargin - a.demMargin)
        .map((r) => {
          const spread = Z90 * Math.sqrt(r.sigma * r.sigma + TAU_NAT * TAU_NAT + TAU_REG * TAU_REG);
          return {
            ...r,
            name: lang === 'ko' ? r.stateKo : r.label,
            pWin: analyticWinProb(r.demMargin, r.sigma, TAU_NAT, TAU_REG),
            lo: r.demMargin - spread,
            hi: r.demMargin + spread,
          };
        }),
    [lang],
  );

  // Tracker names: the 12 forecast races plus Mississippi, which was outside
  // the forecast battlegrounds but is tracked as an uncalled race.
  const trackerRaces = useMemo(
    () => [...races, { id: 'MS-SEN', name: lang === 'ko' ? '미시시피' : 'Mississippi' }],
    [races, lang],
  );

  const n = MODEL_NOTES.sims.toLocaleString(lang === 'ko' ? 'ko-KR' : 'en-US');
  const kpis = [
    { key: 'senateKpi' as const, r: senate, need: SENATE_BASELINE.needed, extra: null },
    { key: 'houseKpi' as const, r: house, need: HOUSE_BASELINE.needed, extra: t(lang, 'houseAssume') },
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100" lang={lang}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <CountrySwitch lang={lang} active="us" />
        {/* Header */}
        <header className="mb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded bg-white/5 px-2 py-1 text-neutral-400">
              {t(lang, 'resultsAsOf', {
                date: new Date('2026-11-28T12:00:00-05:00').toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                }),
              })}
            </span>
            <button
              type="button"
              onClick={switchLang}
              className="ml-auto rounded border border-white/15 px-3 py-1 text-neutral-200 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              {t(lang, 'langSwitch')}
            </button>
          </div>
          <h1 className="mt-3 text-3xl font-bold">{t(lang, 'title')}</h1>
          <p className="mt-1 text-neutral-400">{t(lang, 'subtitle', { n })}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <a
              href="/maps"
              className="rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10"
            >
              <div className="font-semibold text-blue-300">
                {lang === 'ko' ? '🗺️ 카운티 지도' : '🗺️ County maps'}
              </div>
              <div className="mt-1 text-sm text-neutral-400">
                {lang === 'ko'
                  ? '3,100개 카운티 · 2024 득표율 · 2020→2024 스윙 · 주별 학력 격차'
                  : '3,100 counties · 2024 vote share · 2020→2024 swing · diploma divide by state'}
              </div>
            </a>
            <a
              href="/ask"
              className="rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10"
            >
              <div className="font-semibold text-blue-300">
                {lang === 'ko' ? '❓ 데이터에 묻기' : '❓ Ask the Data'}
              </div>
              <div className="mt-1 text-sm text-neutral-400">
                {lang === 'ko'
                  ? '영어로 질문하면 AI가 SQL을 짜서 답합니다'
                  : 'Ask in English — AI writes the SQL and answers'}
              </div>
            </a>
          </div>
        </header>

        {/* Tabs */}
        <div role="tablist" aria-label={t(lang, 'title')} className="flex gap-1 border-b border-white/10">
          {(['forecast', 'messages', 'georgia', 'paper', 'polymarket'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => switchTab(k)}
              className={`-mb-px min-h-[44px] rounded-t-lg border px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                tab === k ? 'border-white/10 border-b-neutral-950 bg-neutral-950 text-neutral-100' : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {t(lang, k === 'forecast' ? 'tabForecast' : k === 'messages' ? 'tabMessages' : k === 'georgia' ? 'tabGeorgia' : k === 'paper' ? 'tabPaper' : 'tabPolymarket')}
            </button>
          ))}
        </div>

        {tab === 'messages' && <MessageTab lang={lang} races={races} />}

        {tab === 'georgia' && <GeorgiaTab lang={lang} />}

        {tab === 'paper' && <PaperTab lang={lang} />}

        {tab === 'polymarket' && <PolymarketTab lang={lang} />}

        {tab === 'forecast' && (
          <div className="mt-6">
            {/* Final called results — leads the board now that every race is called */}
            <FinalResults
              lang={lang}
              forecast={{
                senateExpected: senate.expectedDemSeats,
                senateLo: senate.seatBand.p10,
                senateHi: senate.seatBand.p90,
                houseExpected: house.expectedDemSeats,
                houseLo: house.seatBand.p10,
                houseHi: house.seatBand.p90,
              }}
            />

            {/* Election results tracker — per-race counts (Nov 20 interim snapshot) */}
            <LiveTracker lang={lang} races={trackerRaces} daysLeft={daysLeft} />

            {/* Turnout — verified Nov 13: second-highest midterm rate since 1914 */}
            <p className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-neutral-300">
              {t(lang, 'turnoutLine')}
            </p>

            {/* Pre-election forecast, kept as a record */}
            <div className="mt-8">
              <h2 className="text-xl font-semibold">{t(lang, 'archiveTitle')}</h2>
              <p className="mt-1 text-sm text-neutral-400">{t(lang, 'archiveNote')}</p>
            </div>
            {/* KPI cards with seat distributions */}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {kpis.map(({ key, r, need, extra }) => (
                <div key={key} className="rounded-xl border border-white/10 bg-white/5 p-5">
                  <div className="text-sm text-neutral-400">{t(lang, key)}</div>
                  <div className="mt-1 text-4xl font-bold text-blue-400">{pct(r.demWinProb)}</div>
                  <div className="mt-2 text-sm text-neutral-400">
                    {t(lang, 'expected', { e: r.expectedDemSeats.toFixed(1), need })} ·{' '}
                    {t(lang, 'band', { lo: r.seatBand.p10, hi: r.seatBand.p90 })}
                  </div>
                  {extra && <div className="mt-1 text-xs text-amber-300/80">{extra}</div>}
                  <div className="mt-3 text-xs font-semibold text-neutral-300">{t(lang, 'distTitle')}</div>
                  <SeatDistribution lang={lang} result={r} needed={need} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-neutral-500">{t(lang, 'distNote')}</p>
            {inputAge !== null && (
              <p className="mt-1 text-xs text-neutral-400">
                {t(lang, 'kpiUpdated', { date: DATA_AS_OF, d: inputAge, run: runId })}
              </p>
            )}

            {/* Forecast history */}
            <section className="mt-6 rounded-xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-xl font-semibold">{t(lang, 'historyTitle')}</h2>
              <p className="mt-1 text-sm text-neutral-400">{t(lang, 'historyNote')}</p>
              <div className="mt-4 h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={FORECAST_HISTORY} margin={{ left: 8, right: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="label" stroke="#888" tick={{ fill: '#aaa', fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={60} />
                    <YAxis stroke="#888" tick={{ fill: '#aaa', fontSize: 12 }} domain={[40, 100]} tickFormatter={(v: number) => `${v}%`} />
                    <Tooltip
                      contentStyle={{ background: '#111', border: '1px solid #333' }}
                      formatter={(value) => [`${Number(value).toFixed(1)}%`, '']}
                      labelFormatter={(label) => String(label)}
                    />
                    <Line type="monotone" dataKey="senateP" name={lang === 'ko' ? '상원' : 'Senate'} stroke="#60a5fa" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="houseP" name={lang === 'ko' ? '하원' : 'House'} stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 space-y-1 text-sm text-neutral-400">
                {FORECAST_HISTORY.map((h) => (
                  <li key={h.label}>
                    <span className="font-mono text-neutral-500">{h.date}</span> · {lang === 'ko' ? h.labelKo : h.label} →{' '}
                    <span className="font-mono text-blue-300">{h.senateP.toFixed(1)}%</span> /{' '}
                    <span className="font-mono text-amber-300">{h.houseP.toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Senate battleground chart (vertical layout keeps labels off the 4-pt line) */}
            <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-xl font-semibold">{t(lang, 'battleTitle')}</h2>
              <p className="mt-1 text-sm text-neutral-400">{t(lang, 'battleNote')}</p>
              <div className="mt-4 h-[460px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={races} layout="vertical" margin={{ left: 8, right: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis type="number" stroke="#888" tick={{ fill: '#aaa', fontSize: 12 }} />
                    <YAxis type="category" dataKey="name" width={110} stroke="#888" tick={{ fill: '#ddd', fontSize: 13 }} />
                    <Tooltip
                      contentStyle={{ background: '#111', border: '1px solid #333' }}
                      formatter={(value) => [margin(Number(value)), lang === 'ko' ? '민주당 우위' : 'Dem margin']}
                      labelFormatter={(label) => {
                        const r = races.find((d) => d.name === String(label));
                        return r ? `${r.label} · ${r.demCandidate} vs ${r.repCandidate}` : String(label);
                      }}
                    />
                    <ReferenceLine x={0} stroke="#666" />
                    <ReferenceLine x={4} stroke="#fbbf24" strokeDasharray="5 5" label={{ value: '4pt', fill: '#fbbf24', fontSize: 12, position: 'top' }} />
                    <Bar dataKey="demMargin">
                      {races.map((d) => (
                        <Cell key={d.id} fill={d.demMargin >= 0 ? DEM_BLUE : REP_RED} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Race table with uncertainty band */}
            <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-xl font-semibold">{t(lang, 'detailTitle')}</h2>
              {/* Mobile cards */}
              <div className="mt-4 space-y-3 md:hidden">
                {races.map((d) => (
                  <div key={d.id} className="rounded-lg border border-white/10 bg-white/5 p-3">
                    <div className="flex items-baseline justify-between">
                      <div className="font-medium">
                        {d.name} {lang === 'ko' && <span className="text-xs text-neutral-500">({d.label})</span>}
                      </div>
                      <div className="font-mono text-lg">{pct(d.pWin)}</div>
                    </div>
                    <div className="mt-1 text-xs text-neutral-400">
                      {d.demCandidate} vs {d.repCandidate}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      <span className={`font-mono ${d.demMargin >= 0 ? 'text-blue-300' : 'text-rose-300'}`}>
                        {t(lang, 'thAvg')}: {margin(d.demMargin)}
                      </span>
                      <span className="font-mono text-neutral-400">
                        {t(lang, 'thBand')}: {margin(d.lo)} ~ {margin(d.hi)}
                      </span>
                      <span className="text-neutral-400">{tRating(lang, d.rating)}</span>
                    </div>
                  </div>
                ))}
              </div>
              <table className="mt-4 hidden w-full text-left text-sm md:table">
                <thead>
                  <tr className="border-b border-white/10 text-neutral-400">
                    <th className="py-2 pr-4">{t(lang, 'thState')}</th>
                    <th className="py-2 pr-4">{t(lang, 'thDem')}</th>
                    <th className="py-2 pr-4">{t(lang, 'thRep')}</th>
                    <th className="py-2 pr-4">{t(lang, 'thAvg')}</th>
                    <th className="py-2 pr-4">{t(lang, 'thBand')}</th>
                    <th className="py-2 pr-4">{t(lang, 'thRating')}</th>
                    <th className="py-2">{t(lang, 'thProb')}</th>
                  </tr>
                </thead>
                <tbody>
                  {races.map((d) => (
                    <tr key={d.id} className="border-b border-white/5">
                      <td className="py-2 pr-4 font-medium">
                        {d.name} {lang === 'ko' && <span className="text-neutral-500">({d.label})</span>}
                      </td>
                      <td className="py-2 pr-4">{d.demCandidate}</td>
                      <td className="py-2 pr-4">{d.repCandidate}</td>
                      <td className={`py-2 pr-4 font-mono ${d.demMargin >= 0 ? 'text-blue-300' : 'text-rose-300'}`}>{margin(d.demMargin)}</td>
                      <td className="py-2 pr-4 font-mono text-neutral-400">
                        {margin(d.lo)} ~ {margin(d.hi)}
                      </td>
                      <td className="py-2 pr-4 text-neutral-400">{tRating(lang, d.rating)}</td>
                      <td className="py-2 font-mono">{pct(d.pWin)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Latest individual polls (display-only; the model reads RCP averages) */}
            <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-xl font-semibold">{t(lang, 'pollsTitle')}</h2>
              <p className="mt-1 text-sm text-neutral-400">
                {t(lang, 'pollsMeta', { released: NYT_SIENA_OCT_2026.released })} ·{' '}
                {(() => {
                  const ms = NYT_SIENA_OCT_2026.races.map((r) => r.demPct - r.repPct);
                  return t(lang, 'pollsSummary', {
                    n: ms.length,
                    d: ms.filter((m) => m > 0).length,
                    r: ms.filter((m) => m < 0).length,
                    t: ms.filter((m) => m === 0).length,
                  });
                })()}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {NYT_SIENA_OCT_2026.races.map((p) => (
                  <PollCard key={p.id} lang={lang} p={p} rcpMargin={SENATE_BATTLEGROUND.find((r) => r.id === p.id)?.demMargin} />
                ))}
                {OTHER_RECENT_POLLS.map((p) => (
                  <PollCard key={p.id} lang={lang} p={p} pollster={`${p.pollster}, ${p.released}`} rcpMargin={SENATE_BATTLEGROUND.find((r) => r.id === p.id)?.demMargin} />
                ))}
              </div>
              <p className="mt-3 text-xs text-amber-300/80">{t(lang, 'pollsNote')}</p>
              <p className="mt-1 text-xs text-neutral-500">
                {POLL_SOURCE_URLS.map((u, i) => (
                  <span key={u}>
                    {i > 0 && ' · '}
                    <a className="underline" href={u} target="_blank" rel="noreferrer">
                      {u.replace(/^https:\/\/(www\.)?/, '').split('/')[0]}
                    </a>
                  </span>
                ))}
              </p>
            </section>

            {/* House panel */}
            <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-xl font-semibold">{t(lang, 'houseTitle')}</h2>
              <div className="mt-3 grid gap-4 text-sm md:grid-cols-3">
                <div>
                  <div className="text-neutral-400">{t(lang, 'generic')}</div>
                  <div className="mt-1 text-2xl font-bold text-blue-400">D+{HOUSE_SNAPSHOT.genericBallotDemMargin.toFixed(1)}</div>
                  <div className="text-neutral-500">{HOUSE_SNAPSHOT.genericBallotSource}</div>
                </div>
                <div>
                  <div className="text-neutral-400">{t(lang, 'compDist', { n: HOUSE_SNAPSHOT.competitiveDistricts.n })}</div>
                  <div className="mt-1 text-2xl font-bold">
                    {HOUSE_SNAPSHOT.competitiveDistricts.dem} : {HOUSE_SNAPSHOT.competitiveDistricts.rep}
                  </div>
                  <div className="text-neutral-500">
                    {HOUSE_SNAPSHOT.competitiveDistricts.dates} · {HOUSE_SNAPSHOT.competitiveDistricts.source}
                  </div>
                </div>
                <div>
                  <div className="text-neutral-400">{t(lang, 'houseSim')}</div>
                  <div className="mt-1 text-2xl font-bold text-blue-400">{pct(house.demWinProb)}</div>
                  <div className="text-neutral-500">{t(lang, 'band', { lo: house.seatBand.p10, hi: house.seatBand.p90 })}</div>
                </div>
              </div>
              <p className="mt-3 text-xs text-amber-300/80">{t(lang, 'houseNote')}</p>
            </section>

            {/* Methodology */}
            <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5 text-sm">
              <h2 className="text-xl font-semibold">{t(lang, 'methodTitle')}</h2>
              <p className="mt-3 text-neutral-300">{t(lang, 'method1')}</p>
              <p className="mt-2 font-mono text-neutral-300">P(D wins i) = Φ(mᵢ / √(σᵢ² + τ_nat² + τ_reg²)); race outcome = mᵢ + s_nat + s_reg + σᵢ·εᵢ</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-neutral-400">
                <li>{t(lang, 'mTau', { tau: TAU_NAT, taureg: TAU_REG })}</li>
                <li>{t(lang, 'mSigma')}</li>
                <li>{t(lang, 'mSims', { n, seed: MODEL_NOTES.seed })}</li>
                <li>{t(lang, 'mGeneric')}</li>
                <li>{t(lang, 'mPollBias')}</li>
              </ul>
              <h3 className="mt-4 font-semibold text-amber-300">{t(lang, 'assumptions')}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-amber-200/80">
                <li>{t(lang, 'aSigma')}</li>
                <li>{t(lang, 'aTau', { tau: TAU_NAT, taureg: TAU_REG })}</li>
                <li>{t(lang, 'aRcv')}</li>
                <li>{t(lang, 'aSenateAll')}</li>
                <li>{t(lang, 'aHouseDistricts')}</li>
              </ul>
              <h3 className="mt-4 font-semibold">{t(lang, 'sources')}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-neutral-400">
                {SOURCE_URLS.map((u) => (
                  <li key={u}>
                    <a className="underline" href={u} target="_blank" rel="noreferrer">
                      {u.replace(/^https:\/\/(www\.)?/, '')}
                    </a>
                  </li>
                ))}
              </ul>
            </section>

          </div>
        )}

        {/* Editorial charter */}
        <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5 text-sm">
          <h2 className="text-xl font-semibold">{t(lang, 'charterTitle')}</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-neutral-300">
            {tl(lang, 'charter').map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
        </section>

        <footer className="mt-8 border-t border-white/10 pt-4 text-xs text-neutral-500">
          {t(lang, 'footer')} · {runId} · {DATA_SOURCE}, {DATA_AS_OF}
        </footer>
      </div>
    </div>
  );
}
