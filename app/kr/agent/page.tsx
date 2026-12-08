// Electoral Evidence Agent tab (Korean elections 2012–2025).
// Client component: asks /api/agent (Muse Spark function calling over BigQuery
// kr_precinct) and renders the short answer first, then charts derived from
// the tool results, then the tool trace and the archive-index citations.
// Every number shown comes from a tool call.
// The language toggle drives both the page chrome AND the answer language:
// the page sends lang with the question, and the API answers in that language
// (with English proper names when lang is "en"), even if the question itself
// is written in the other language.
"use client";
import { useEffect, useState, type ReactNode } from "react";
import { CANDIDATE_EN } from "../../api/agent/lib/names";
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

// Minimal answer renderer: the model returns Markdown, but the page used to
// show it as plain text (literal ** markers). Render bold, links, headers,
// and lists. Text is never injected as HTML — React escapes all string
// children — so a model answer containing HTML tags displays as text.
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*)|(https?:\/\/[^\s)]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[1]) {
      nodes.push(<strong key={`${keyPrefix}-b${i}`}>{m[1].slice(2, -2)}</strong>);
    } else if (m[2]) {
      nodes.push(<a key={`${keyPrefix}-a${i}`} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline">{m[2]}</a>);
    }
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function renderAnswer(text: string): ReactNode[] {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") { i++; continue; }
    if (/^\s*-\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*-\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={key++} className="list-disc space-y-1 pl-5">
          {items.map((it, j) => <li key={j}>{renderInline(it, `ul${key}-${j}`)}</li>)}
        </ul>,
      );
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={key++} className="list-decimal space-y-1 pl-5">
          {items.map((it, j) => <li key={j}>{renderInline(it, `ol${key}-${j}`)}</li>)}
        </ol>,
      );
      continue;
    }
    const header = line.match(/^#{1,6}\s+(.*)$/);
    if (header) {
      blocks.push(<p key={key++} className="font-semibold">{renderInline(header[1], `h${key}`)}</p>);
      i++;
      continue;
    }
    blocks.push(<p key={key++}>{renderInline(line, `p${key}`)}</p>);
    i++;
  }
  return blocks;
}

type Step = {
  tool: string; args: Record<string, unknown>; ok: boolean;
  data?: unknown; error?: { code: string; message_en: string; message_ko: string; suggestions: string[] };
};
type Citation = { election: number; election_year: number; citation_url: string };
type Res = {
  answer?: string; steps?: Step[]; citations?: Citation[]; source?: string;
  abstain?: boolean; reason?: string; error?: string;
  model?: string; fallback?: boolean; fallback_reason?: string;
  share_token?: string;
  // Present when the answer was loaded from a permalink (/api/agent/answer).
  stored?: boolean; id?: string; created_at?: string; revision?: string | null; question?: string;
};

const EXAMPLES_KO = [
  "부천시 투표율 추이 2012 → 2025?",
  "2017→2022년 심상정 득표율이 가장 많이 떨어진 지역 5곳은?",
  "2025년 서울특별시|송파구 1위와 2위의 표 차이는?",
  "Who won 서울특별시|송파구 in 2025, and by how much?",
];

// UI chrome strings. The toggle switches page titles/labels AND the answer
// language (sent to /api/agent as lang); the question itself may be in
// either language.
type Lang = "ko" | "en";
const T: Record<Lang, {
  back: string; title: string; desc: string; placeholder: string; ask: string;
  emptyQ: string; unavailable: string; notConfigured: string; abstain: string;
  fallback: string; trace: string; details: string; sources: string;
  citationSuffix: string; failed: string; neutrality: string; builtFor: string;
  builtForLink: string; verified: string; howTitle: string; howIntro: string;
  howCaption: string; howAlt: string;
  downloadReport: string; reportTitle: string; reportQuestion: string;
  reportAsked: string; reportAnswer: string; reportTrace: string;
  reportSources: string; reportNote: string;
  sheetPrecinct: string; sheetSamples: string; sheetPage: string;
  sheetOriginal: string; sheetsTitle: string;
  chartsTitle: string; chartNote: string;
  turnoutTrend: string; candidateShares: string; swingRanking: string;
  marginTrend: string; national: string;
  makeLink: string; linkMaking: string; linkReady: string; copy: string; copied: string;
  linkFailed: string; shareNote: string; storedBanner: string; storedLoadFailed: string;
  fbOpen: string; fbTitle: string; fbKind: string; fbKinds: Record<string, string>;
  fbNote: string; fbSource: string; fbSubmit: string; fbSending: string; fbThanks: string;
  fbFailed: string; fbNoteShort: string; fbBadUrl: string;
}> = {
  ko: {
    back: "← 한국 대선 데이터로 돌아가기",
    title: "선거 증거 에이전트",
    desc: "한국 대통령 선거 18대(2012)–21대(2025)에 대해 물어보세요. 모든 숫자는 BigQuery 도구 호출에서 가져오며, 모델이 지어낸 수치는 없습니다. 출처는 선거별 아카이브 색인 페이지입니다. 한국어·영어로 질문할 수 있고, 답변 언어는 위의 토글이 정합니다.",
    placeholder: "예: 부천시 투표율 추이 2012 → 2025?",
    ask: "묻기",
    emptyQ: "질문을 입력하세요.",
    unavailable: "에이전트를 사용할 수 없습니다.",
    notConfigured: "서비스에 Meta Model API 키가 설정되지 않았습니다. 관리자가 META_MODEL_API_KEY를 설정한 뒤 다시 시도하세요.",
    abstain: "자료에서 답할 수 없습니다.",
    fallback: "Meta API 문제로 Gemini가 대신 답했습니다. 수치 출처(도구)는 동일합니다.",
    trace: "도구 호출 기록 (Tool trace)",
    details: "자세히 보기",
    sources: "출처: ",
    citationSuffix: "년 선거 아카이브 색인 →",
    failed: "실패",
    neutrality: "중립 원칙: 이 에이전트는 공식 발표 수치만 보고하며, 후보·공직자·정당·정책에 대해 추천·평가·예측하지 않습니다.",
    builtFor: "2026 Meta Global AI Developer Hackathon(10월 27–28일)에서 새로 만든 기능입니다. 해커톤 중 만든 부분과 기존 허브의 구분은 ",
    builtForLink: "README에서 확인하세요",
    verified: "검증: 21대 개표지 50페이지 표본에서 SAM 3.1이 찾은 표 영역의 수치를 공식 총계와 대조해 218개 셀 전부 일치했습니다(50/50 페이지).",
    howTitle: "검증은 어떻게 되나",
    howIntro: "SAM 3.1이 개표지에서 표 영역을 찾고, 에이전트는 그 안의 숫자를 읽어 공식 총계와 대조합니다. SAM이 숫자 자체를 뽑아내는 것은 아닙니다.",
    howCaption: "울산광역시 북구 농소2동제7투 개표지(21대). 테두리가 SAM 3.1이 찾은 6개 표 영역입니다. 읽은 수치 5개가 공식 수치와 전부 일치했습니다: 이재명 989, 김문수 989(동표), 이준석 188, 권영국 50, 송진호 5.",
    howAlt: "SAM 3.1이 찾은 표 영역이 표시된 21대 개표지",
    downloadReport: "리포트 다운로드 (.md)",
    reportTitle: "선거 증거 에이전트 리포트",
    reportQuestion: "질문",
    reportAsked: "작성",
    reportAnswer: "짧은 답",
    reportTrace: "도구 호출 기록",
    reportSources: "출처",
    reportNote: "이 리포트는 에이전트 출력물입니다. 수치는 도구 호출에서 가져왔고, 출처는 선거별 아카이브 색인 페이지입니다. 중앙선거관리위원회 공식 공표물이 아닙니다.",
    sheetPrecinct: "이 투표구의 원본 상황표입니다.",
    sheetSamples: "이 구역의 표본 상황표입니다. 합산 수치에 대응하는 단일 장이 아닙니다.",
    sheetPage: "상황표 페이지",
    sheetOriginal: "원본 이미지",
    sheetsTitle: "개표상황표",
    chartsTitle: "차트",
    chartNote: "아래 차트는 답변에 이미 나온 도구 수치 그대로입니다. 새로 계산한 수치가 없습니다.",
    turnoutTrend: "투표율 추이",
    candidateShares: "후보 득표율",
    swingRanking: "스윙 순위",
    marginTrend: "마진 추이",
    national: "전국",
    makeLink: "고정 링크 만들기",
    linkMaking: "링크 만드는 중…",
    linkReady: "이 답변의 고정 링크입니다. 참가작에 수치 출처로 인용할 수 있습니다.",
    copy: "복사",
    copied: "복사됨",
    linkFailed: "링크를 만들지 못했습니다. 잠시 후 다시 시도하세요.",
    shareNote: "링크를 만들거나 신고하면 이 질문과 답변이 저장되고, 링크를 가진 누구나 볼 수 있습니다. 링크는 답변 후 24시간 안에 만들 수 있습니다.",
    storedBanner: "저장된 답변입니다. 서버가 답한 내용을 그대로 보관한 것으로, 이후 수정되지 않습니다.",
    storedLoadFailed: "저장된 답변을 찾을 수 없습니다.",
    fbOpen: "수치가 틀림 신고",
    fbTitle: "어떤 수치가 틀렸나요?",
    fbKind: "유형",
    fbKinds: { wrong_figure: "수치가 원본과 다름", wrong_region: "지역·투표구가 잘못됨", missing_data: "있어야 할 자료가 없음", other: "기타" },
    fbNote: "틀린 수치와 맞다고 보는 값을 적어 주세요. 예: 종로구 투표수 99,261이 상황표에는 99,216",
    fbSource: "근거 링크 (선택). 예: 개표상황표 이미지 주소",
    fbSubmit: "신고 보내기",
    fbSending: "보내는 중…",
    fbThanks: "신고가 접수되었습니다. 원본으로 확인한 뒤 평가 문항에 반영합니다.",
    fbFailed: "신고를 보내지 못했습니다. 잠시 후 다시 시도하세요.",
    fbNoteShort: "내용을 5자 이상 적어 주세요.",
    fbBadUrl: "근거 링크는 http:// 또는 https:// 로 시작해야 합니다.",
  },
  en: {
    back: "← Back to Korean election data",
    title: "Electoral Evidence Agent",
    desc: "Ask about Korean presidential elections, 18th (2012) – 21st (2025). Every number comes from a BigQuery tool call — never invented by the model. Citations are the election archive index pages. Ask in Korean or English — answers follow the language toggle above.",
    placeholder: "e.g. Bucheon turnout trend 2012 → 2025?",
    ask: "Ask",
    emptyQ: "Enter a question.",
    unavailable: "The agent is unavailable.",
    notConfigured: "The Meta Model API key is not configured for this service. An administrator must set META_MODEL_API_KEY and try again.",
    abstain: "Cannot answer from the data.",
    fallback: "Meta API issue — Gemini answered instead. The numbers still come from the same tools.",
    trace: "Tool trace",
    details: "Details",
    sources: "Sources: ",
    citationSuffix: " election archive index →",
    failed: "failed",
    neutrality: "Neutrality rule: the agent reports officially published figures only and never recommends, evaluates, or predicts candidates, officials, parties, or policy positions.",
    builtFor: "Built Oct 27–28, 2026 for the Meta Global AI Developer Hackathon. What was built during the hackathon vs the pre-existing Hub is documented in the ",
    builtForLink: "submission README",
    verified: "Verified: on a 50-page sample of 21st-election tally sheets, every cell SAM 3.1 located matched the published totals — 218/218 cells, 50/50 pages.",
    howTitle: "How verification works",
    howIntro: "SAM 3.1 locates the table regions on a tally sheet; the agent reads the figures inside and cross-checks them against the published totals. SAM does not extract the numbers itself.",
    howCaption: "Tally sheet for Nongso-2-dong, 7th precinct, Buk-gu, Ulsan (21st election). Outlines are the 6 table regions SAM 3.1 located. All 5 figures read matched the published totals: Lee Jaemyung 989, Kim Moonsoo 989 (a tie), Lee Junseok 188, Kwon Youngkuk 50, Song Jinho 5.",
    howAlt: "21st-election tally sheet with the table regions SAM 3.1 located",
    downloadReport: "Download report (.md)",
    reportTitle: "Electoral Evidence Agent report",
    reportQuestion: "Question",
    reportAsked: "Generated",
    reportAnswer: "Short answer",
    reportTrace: "Tool trace",
    reportSources: "Sources",
    reportNote: "This report is an agent output. Figures come from tool calls; citations are election archive index pages. It is not an official National Election Commission publication.",
    sheetPrecinct: "Original tally sheet for this precinct.",
    sheetSamples: "Sample sheets from this district — not the single sheet behind an aggregate figure.",
    sheetPage: "Sheet page",
    sheetOriginal: "Original image",
    sheetsTitle: "Tally sheet",
    chartsTitle: "Charts",
    chartNote: "Charts below plot exactly the tool figures already shown in the answer — no new computation.",
    turnoutTrend: "Turnout trend",
    candidateShares: "Candidate shares",
    swingRanking: "Swing ranking",
    marginTrend: "Margin trend",
    national: "National",
    makeLink: "Create permalink",
    linkMaking: "Creating link…",
    linkReady: "Permanent link to this answer. You can cite it as the source of a figure in a competition entry.",
    copy: "Copy",
    copied: "Copied",
    linkFailed: "Could not create the link. Please try again shortly.",
    shareNote: "Creating a link or sending a report stores this question and answer, and anyone with the link can view it. Links can be created within 24 hours of the answer.",
    storedBanner: "Stored answer: kept exactly as the server returned it, never edited afterwards.",
    storedLoadFailed: "Stored answer not found.",
    fbOpen: "Report a wrong figure",
    fbTitle: "Which figure is wrong?",
    fbKind: "Type",
    fbKinds: { wrong_figure: "Figure differs from the source", wrong_region: "Wrong district or precinct", missing_data: "Data that should exist is missing", other: "Other" },
    fbNote: "Write the wrong figure and the value you believe is right, e.g. Jongno votes cast 99,261 but the tally sheet shows 99,216",
    fbSource: "Evidence link (optional), e.g. the tally-sheet image URL",
    fbSubmit: "Send report",
    fbSending: "Sending…",
    fbThanks: "Report received. It will be checked against the source records and added to the evaluation set.",
    fbFailed: "Could not send the report. Please try again shortly.",
    fbNoteShort: "Please write at least 5 characters.",
    fbBadUrl: "The evidence link must start with http:// or https://.",
  },
};

// Sample questions follow the UI language. English chips keep Korean proper
// nouns (district keys, candidate names) because the tools match on those;
// the question framing is English, as in the verified Songpa question.
const EXAMPLES: Record<Lang, string[]> = {
  ko: EXAMPLES_KO,
  en: [
    "Who won 서울특별시|송파구 in 2025, and by how much?",
    "Show the turnout trend for 경기도|부천시 from 2012 to 2025.",
    "Which 5 districts lost the most 심상정 vote share from 2017 to 2022?",
    "What was the margin in 서울특별시|송파구 in 2025?",
  ],
};

function stepSummary(s: Step, lang: Lang): string {
  if (!s.ok) return s.error ? `${s.error.code}: ${lang === "en" ? (s.error.message_en || s.error.message_ko) : (s.error.message_ko || s.error.message_en)}` : T[lang].failed;
  const d = s.data as Record<string, unknown> | undefined;
  if (!d) return "ok";
  if (s.tool === "sheet_lookup" && Array.isArray(d.sheets)) {
    const level = typeof d.level === "string" ? d.level : "";
    const count = typeof d.sheet_count === "number" ? d.sheet_count : d.sheets.length;
    return `${d.sheets.length} sheet${d.sheets.length === 1 ? "" : "s"} (${level}, ${count} indexed)`;
  }
  if (typeof d.turnout_pct === "number") return `turnout ${d.turnout_pct}%`;
  if (typeof d.margin_votes === "number") {
    const w = d.winner as { name?: string } | undefined;
    const wName = w?.name ? (lang === "en" ? (CANDIDATE_EN[w.name] ?? w.name) : w.name) : "";
    return `${wName} +${d.margin_votes} votes (${d.margin_pp}pp)`;
  }
  if (Array.isArray(d.rows)) return `${d.rows.length} rows`;
  if (Array.isArray(d.candidates)) return `${d.candidates.length} candidates`;
  return "ok";
}

// ---- Charts (roadmap item 1, 2026-11-03) ----
// Derived ONLY from the tool steps already returned with the answer: no new
// API call, no new computation, so a chart cannot diverge from the text.
// A chart appears only when its data supports it: turnout/margin trends
// need 2+ elections for the same unit; a single value stays text-only.
// District labels stay as the tool's district_key (Korean) in both
// languages — the answer prose carries the romanized names in EN mode.
const ELECTION_YEAR: Record<number, number> = { 18: 2012, 19: 2017, 20: 2022, 21: 2025 };
const CHART_BLUE = "#60a5fa";
const CHART_GRID = "rgba(255,255,255,0.1)";
const CHART_TICK = "#a3a3a3";

type ChartSpec =
  | { kind: "line"; title: string; points: { year: number; value: number }[] }
  | { kind: "bar"; title: string; bars: { name: string; value: number }[]; zeroLine: boolean };

function stepArgs(s: Step): Record<string, unknown> {
  return (s.args ?? {}) as Record<string, unknown>;
}
function districtLabel(s: Step, lang: Lang): string {
  const a = stepArgs(s);
  const dk = typeof a.district_key === "string" ? a.district_key : null;
  const precinct = typeof a.precinct === "string" ? a.precinct : null;
  if (dk) return precinct ? `${dk} ${precinct}` : dk;
  return T[lang].national;
}

function buildCharts(steps: Step[], lang: Lang): ChartSpec[] {
  const t = T[lang];
  const specs: ChartSpec[] = [];
  // Turnout trend: group turnout steps by unit, keep groups with 2+ points.
  const turnoutGroups = new Map<string, { label: string; pts: Map<number, number> }>();
  // Margin trend: same grouping, bars by year.
  const marginGroups = new Map<string, { label: string; pts: Map<number, number> }>();
  for (const s of steps) {
    if (!s.ok) continue;
    const d = s.data as Record<string, unknown> | undefined;
    if (!d) continue;
    const a = stepArgs(s);
    if (s.tool === "turnout" && typeof d.turnout_pct === "number"
      && typeof a.election === "number" && ELECTION_YEAR[a.election]) {
      const key = typeof a.district_key === "string"
        ? `${a.district_key}|${typeof a.precinct === "string" ? a.precinct : ""}`
        : "national";
      if (!turnoutGroups.has(key)) turnoutGroups.set(key, { label: districtLabel(s, lang), pts: new Map() });
      const g = turnoutGroups.get(key)!;
      if (!g.pts.has(ELECTION_YEAR[a.election])) g.pts.set(ELECTION_YEAR[a.election], d.turnout_pct);
    }
    if (s.tool === "margin" && typeof d.margin_votes === "number"
      && typeof a.election === "number" && ELECTION_YEAR[a.election]) {
      const key = typeof a.district_key === "string"
        ? `${a.district_key}|${typeof a.precinct === "string" ? a.precinct : ""}`
        : "national";
      if (!marginGroups.has(key)) marginGroups.set(key, { label: districtLabel(s, lang), pts: new Map() });
      const g = marginGroups.get(key)!;
      if (!g.pts.has(ELECTION_YEAR[a.election])) g.pts.set(ELECTION_YEAR[a.election], d.margin_votes);
    }
  }
  for (const g of turnoutGroups.values()) {
    if (g.pts.size < 2) continue;
    const points = [...g.pts.entries()].sort((x, y) => x[0] - y[0])
      .map(([year, value]) => ({ year, value }));
    specs.push({ kind: "line", title: `${t.turnoutTrend} — ${g.label}`, points });
  }
  for (const g of marginGroups.values()) {
    if (g.pts.size < 2) continue;
    const bars = [...g.pts.entries()].sort((x, y) => x[0] - y[0])
      .map(([year, value]) => ({ name: String(year), value }));
    specs.push({ kind: "bar", title: `${t.marginTrend} — ${g.label}`, bars, zeroLine: false });
  }
  // One chart per chartable step: candidate shares, swing ranking.
  for (const s of steps) {
    if (!s.ok) continue;
    const d = s.data as Record<string, unknown> | undefined;
    if (!d) continue;
    const a = stepArgs(s);
    if (s.tool === "precinct_lookup" && Array.isArray(d.candidates)) {
      const bars = (d.candidates as Record<string, unknown>[])
        .filter((c) => typeof c.share_pct === "number" && typeof c.name === "string")
        .map((c) => ({
          name: lang === "en" ? (CANDIDATE_EN[c.name as string] ?? (c.name as string)) : (c.name as string),
          value: c.share_pct as number,
        }))
        .sort((x, y) => y.value - x.value);
      if (bars.length >= 2) {
        const year = typeof a.election === "number" ? ELECTION_YEAR[a.election] : undefined;
        specs.push({ kind: "bar",
          title: `${t.candidateShares} — ${districtLabel(s, lang)}${year ? ` ${year}` : ""}`,
          bars, zeroLine: false });
      }
    }
    if (s.tool === "swing_calculation" && Array.isArray(d.rows)) {
      // Ranking mode only: district-mode swing returns candidates, not rows.
      const bars = (d.rows as Record<string, unknown>[])
        .filter((r) => typeof r.swing_pp === "number" && typeof r.district_key === "string")
        .map((r) => ({ name: r.district_key as string, value: r.swing_pp as number }));
      if (bars.length >= 2) {
        const who = typeof a.candidate === "string" ? a.candidate
          : typeof a.bloc === "string" ? a.bloc : "";
        const ea = typeof a.election_a === "number" ? ELECTION_YEAR[a.election_a] : undefined;
        const eb = typeof a.election_b === "number" ? ELECTION_YEAR[a.election_b] : undefined;
        specs.push({ kind: "bar",
          title: `${t.swingRanking}${who ? ` — ${lang === "en" && who in CANDIDATE_EN ? CANDIDATE_EN[who] : who}` : ""}${ea && eb ? ` ${ea}→${eb}` : ""}`,
          bars, zeroLine: true });
      }
    }
  }
  return specs;
}

function ChartCard({ spec }: { spec: ChartSpec }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/30 p-4">
      <h3 className="text-sm font-semibold text-neutral-200">{spec.title}</h3>
      <div className="mt-2 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {spec.kind === "line" ? (
            <LineChart data={spec.points} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid stroke={CHART_GRID} />
              <XAxis dataKey="year" tick={{ fill: CHART_TICK, fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fill: CHART_TICK, fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "#171717", border: "1px solid rgba(255,255,255,0.15)" }} />
              <Line type="monotone" dataKey="value" stroke={CHART_BLUE} strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          ) : (
            <BarChart data={spec.bars} layout="vertical" margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid stroke={CHART_GRID} />
              <XAxis type="number" tick={{ fill: CHART_TICK, fontSize: 12 }} />
              <YAxis type="category" dataKey="name" width={150} tick={{ fill: CHART_TICK, fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "#171717", border: "1px solid rgba(255,255,255,0.15)" }} />
              {spec.zeroLine && <ReferenceLine x={0} stroke={CHART_TICK} />}
              <Bar dataKey="value" fill={CHART_BLUE} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// SAM 3.1 table-region boxes for the example tally sheet below, from
// sam_run_live50/sam_report.json (page e21_ulsan_39108_p032). Normalized
// [x0, y0, x1, y1] coordinates — rendered as CSS percentages so the
// outlines scale with the image. These are the boxes SAM actually
// returned, not hand-drawn: SAM locates tables, it does not read numbers.
const SAM_BOXES: [number, number, number, number][] = [
  [0.592, 0.321, 0.947, 0.593],
  [0.59, 0.215, 0.943, 0.283],
  [0.044, 0.651, 0.949, 0.716],
  [0.039, 0.217, 0.579, 0.286],
  [0.046, 0.777, 0.951, 0.877],
  [0.042, 0.323, 0.582, 0.595],
];

export default function Agent() {
  const [q, setQ] = useState("");
  const [askedQ, setAskedQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState("");
  const [lang, setLang] = useState<Lang>("ko");
  const [link, setLink] = useState<string | null>(null);
  const [linkState, setLinkState] = useState<"idle" | "making" | "failed">("idle");
  const [copied, setCopied] = useState(false);
  const [fbOpen, setFbOpen] = useState(false);
  const [fbKind, setFbKind] = useState("wrong_figure");
  const [fbNote, setFbNote] = useState("");
  const [fbSource, setFbSource] = useState("");
  const [fbState, setFbState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [fbErr, setFbErr] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("lang") === "en") setLang("en");
    // Permalink: /kr/agent?a=<id> shows the stored answer as it was produced.
    const id = params.get("a");
    if (id && /^[A-Za-z0-9_-]{12}$/.test(id)) {
      setLoading(true);
      fetch(`/api/agent/answer?id=${id}`)
        .then(async (r) => {
          const a = await r.json();
          if (!r.ok) throw new Error(a.error || "not_found");
          setRes(a); setAskedQ(a.question ?? ""); setQ(a.question ?? "");
          setLink(`${window.location.origin}/kr/agent?a=${id}`);
        })
        .catch(() => setErr(T[params.get("lang") === "en" ? "en" : "ko"].storedLoadFailed))
        .finally(() => setLoading(false));
    }
  }, []);
  function resetShare() {
    setLink(null); setLinkState("idle"); setCopied(false);
    setFbOpen(false); setFbNote(""); setFbSource(""); setFbState("idle"); setFbErr("");
  }
  function setPermalinkInUrl(id: string | null) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("a", id); else url.searchParams.delete("a");
    window.history.replaceState(null, "", url);
  }
  async function makeLink() {
    if (!res?.share_token) return;
    setLinkState("making");
    try {
      const r = await fetch("/api/agent/share", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: res.share_token }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setLink(`${window.location.origin}${j.url}`); setPermalinkInUrl(j.id); setLinkState("idle");
    } catch {
      setLinkState("failed");
    }
  }
  async function copyLink() {
    if (!link) return;
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  }
  async function sendFeedback() {
    if (fbNote.trim().length < 5) { setFbErr(t.fbNoteShort); return; }
    if (fbSource.trim() && !/^https?:\/\//i.test(fbSource.trim())) { setFbErr(t.fbBadUrl); return; }
    setFbErr(""); setFbState("sending");
    try {
      const target = res?.stored && res.id ? { answer_id: res.id } : { token: res?.share_token };
      const r = await fetch("/api/agent/feedback", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...target, kind: fbKind, note: fbNote, source_url: fbSource, lang }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setFbState("sent");
      if (!link && j.url) { setLink(`${window.location.origin}${j.url}`); setPermalinkInUrl(j.answer_id); }
    } catch {
      setFbState("failed");
    }
  }
  const t = T[lang];
  const charts = res ? buildCharts(res.steps ?? [], lang) : [];
  function setLanguage(l: Lang) {
    setLang(l);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", l);
    window.history.replaceState(null, "", url);
  }

  async function ask(question?: string) {
    const query = (question ?? q).trim();
    if (!query) { setErr(t.emptyQ); return; }
    setErr(""); setLoading(true); setRes(null); setAskedQ(query);
    resetShare(); setPermalinkInUrl(null);
    try {
      const r = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: query, lang }),
      });
      setRes(await r.json());
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  // Client-side report: question + raw answer + tool trace + citations.
  // No server work, no new numbers: everything in the report is already on
  // screen. The disclaimer keeps it from reading like an official publication.
  function downloadReport() {
    if (!res?.answer) return;
    const lines: string[] = [
      `# ${t.reportTitle}`,
      ``,
      `${t.reportQuestion}: ${askedQ}`,
      `${t.reportAsked}: ${new Date().toLocaleString()}`,
      ``,
      `## ${t.reportAnswer}`,
      ``,
      res.answer,
      ``,
    ];
    if (res.steps && res.steps.length > 0) {
      lines.push(`## ${t.reportTrace}`, ``);
      for (const s of res.steps) lines.push(`- ${s.tool}: ${stepSummary(s, lang)}`);
      lines.push(``);
    }
    if (res.citations && res.citations.length > 0) {
      lines.push(`## ${t.reportSources}`, ``);
      for (const c of res.citations) lines.push(`- ${c.election_year}: ${c.citation_url}`);
      lines.push(``);
    }
    if (res.source) lines.push(`${res.source}`, ``);
    if (res.fallback) lines.push(`${t.fallback}`, ``);
    lines.push(`---`, ``, t.reportNote, ``);
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agent-report-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8 text-neutral-200">
      <div className="flex items-center justify-between">
        <a href="/kr" className="text-sm text-blue-300">{t.back}</a>
        <div className="flex overflow-hidden rounded-lg border border-white/15 text-sm">
          {(["ko", "en"] as Lang[]).map((l) => (
            <button key={l} onClick={() => setLanguage(l)}
              className={`px-3 py-1 ${lang === l ? "bg-teal-800 text-white" : "text-neutral-400"}`}>
              {l === "ko" ? "한국어" : "English"}
            </button>
          ))}
        </div>
      </div>
      <h1 className="mt-3 text-3xl font-bold">{t.title}</h1>
      <p className="mt-1 text-sm text-neutral-400">
        {t.desc}
      </p>

      <div className="mt-6 flex gap-2">
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ask()}
          placeholder={t.placeholder}
          className="flex-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-neutral-100 placeholder:text-neutral-500"
        />
        <button onClick={() => ask()} disabled={loading}
          className="rounded-lg border border-white/15 bg-teal-800 px-5 py-2.5 font-medium text-white disabled:opacity-50">
          {loading ? "…" : t.ask}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES[lang].map((ex) => (
          <button key={ex} onClick={() => { setQ(ex); ask(ex); }}
            className="rounded-md border border-white/15 px-2 py-1 text-xs text-blue-300 hover:bg-white/10">
            {ex}
          </button>
        ))}
      </div>

      {err && <p className="mt-4 text-red-400">{err}</p>}
      {res?.error && (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4">
          <strong>{t.unavailable}</strong>
          <p className="mt-1 text-sm text-neutral-400">
            {res.error === "agent_not_configured"
              ? t.notConfigured
              : `Error: ${res.error}`}
          </p>
        </div>
      )}
      {res?.abstain && (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4">
          <strong>{t.abstain}</strong>
          <p className="mt-1 text-sm text-neutral-400">{res.reason}</p>
        </div>
      )}
      {res?.answer && (
        <div className="mt-6">
          {res.fallback && (
            <div className="mb-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
              {t.fallback}
            </div>
          )}
          <div className="rounded-xl border border-white/10 bg-white/5 p-5">
            <div className="space-y-3 text-base leading-relaxed text-neutral-100">{renderAnswer(res.answer)}</div>
          </div>
          {res.stored && (
            <p className="mt-2 text-xs text-teal-300">
              {t.storedBanner} {res.created_at ? `· ${new Date(res.created_at).toLocaleString()}` : ""}{res.revision ? ` · ${res.revision}` : ""}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={downloadReport}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm text-blue-300 hover:bg-white/10">
              {t.downloadReport}
            </button>
            {!link && res.share_token && (
              <button onClick={makeLink} disabled={linkState === "making"}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm text-blue-300 hover:bg-white/10 disabled:opacity-50">
                {linkState === "making" ? t.linkMaking : t.makeLink}
              </button>
            )}
            {(res.share_token || res.stored) && fbState !== "sent" && (
              <button onClick={() => setFbOpen(!fbOpen)}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm text-amber-300 hover:bg-white/10">
                {t.fbOpen}
              </button>
            )}
          </div>
          {linkState === "failed" && <p className="mt-2 text-sm text-red-400">{t.linkFailed}</p>}
          {link && (
            <div className="mt-3 rounded-lg border border-teal-400/30 bg-teal-400/10 p-3 text-sm">
              <p className="text-teal-200">{t.linkReady}</p>
              <div className="mt-2 flex gap-2">
                <input readOnly value={link} onFocus={(e) => e.target.select()}
                  className="flex-1 rounded border border-white/15 bg-black/30 px-2 py-1 text-xs text-neutral-100" />
                <button onClick={copyLink} className="rounded border border-white/15 px-3 py-1 text-xs text-blue-300 hover:bg-white/10">
                  {copied ? t.copied : t.copy}
                </button>
              </div>
            </div>
          )}
          {fbOpen && fbState !== "sent" && (
            <div className="mt-3 space-y-2 rounded-lg border border-amber-400/30 bg-amber-400/5 p-3 text-sm">
              <p className="font-medium text-amber-200">{t.fbTitle}</p>
              <label className="block text-xs text-neutral-400">
                {t.fbKind}{" "}
                <select value={fbKind} onChange={(e) => setFbKind(e.target.value)}
                  className="ml-1 rounded border border-white/15 bg-black/30 px-2 py-1 text-neutral-100">
                  {Object.entries(t.fbKinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <textarea value={fbNote} onChange={(e) => setFbNote(e.target.value)} maxLength={1000} rows={3}
                placeholder={t.fbNote}
                className="w-full rounded border border-white/15 bg-black/30 px-2 py-1 text-neutral-100 placeholder:text-neutral-500" />
              <input value={fbSource} onChange={(e) => setFbSource(e.target.value)} maxLength={500}
                placeholder={t.fbSource}
                className="w-full rounded border border-white/15 bg-black/30 px-2 py-1 text-neutral-100 placeholder:text-neutral-500" />
              {fbErr && <p className="text-red-400">{fbErr}</p>}
              {fbState === "failed" && <p className="text-red-400">{t.fbFailed}</p>}
              <button onClick={sendFeedback} disabled={fbState === "sending"}
                className="rounded-lg border border-white/15 bg-amber-700/60 px-4 py-1.5 text-white disabled:opacity-50">
                {fbState === "sending" ? t.fbSending : t.fbSubmit}
              </button>
            </div>
          )}
          {fbState === "sent" && <p className="mt-3 text-sm text-emerald-300">{t.fbThanks}</p>}
          {(res.share_token || res.stored) && !res.stored && <p className="mt-2 text-xs text-neutral-500">{t.shareNote}</p>}

          {charts.length > 0 && (
            <div className="mt-4">
              <h2 className="text-sm font-semibold text-neutral-300">{t.chartsTitle}</h2>
              <p className="mt-1 text-xs text-neutral-400">{t.chartNote}</p>
              <div className="mt-2 space-y-3">
                {charts.map((c, i) => <ChartCard key={i} spec={c} />)}
              </div>
            </div>
          )}

          {res.steps && res.steps.length > 0 && (
            <div className="mt-4">
              <h2 className="text-sm font-semibold text-neutral-300">{t.trace}</h2>
              <ul className="mt-2 space-y-2">
                {res.steps.map((s, i) => (
                  <li key={i} className="rounded-lg border border-white/10 bg-black/30 p-3 text-sm">
                    <span className={s.ok ? "text-emerald-300" : "text-red-300"}>
                      {s.ok ? "✓" : "✗"} {s.tool}
                    </span>
                    <span className="ml-2 text-neutral-400">{stepSummary(s, lang)}</span>
                    {s.tool === "sheet_lookup" && s.ok && Array.isArray((s.data as Record<string, unknown> | undefined)?.sheets) && (
                      <div className="mt-3 space-y-3">
                        <p className="text-xs text-neutral-400">
                          {(s.data as Record<string, unknown>).level === "precinct" ? t.sheetPrecinct : t.sheetSamples}
                        </p>
                        {((s.data as Record<string, unknown>).sheets as Record<string, unknown>[]).map((sh, j) => (
                          <figure key={j} className="overflow-hidden rounded-lg border border-white/10">
                            <img src={sh.image_url as string} alt={`${t.sheetsTitle} ${sh.page_id as string}`}
                              loading="lazy" className="block w-full" />
                            <figcaption className="flex flex-wrap items-center gap-3 px-3 py-2 text-xs text-neutral-400">
                              <span>{(sh.precinct as string | null) ?? "—"} · {sh.page_id as string}</span>
                              <a href={sh.page_url as string} target="_blank" rel="noopener noreferrer"
                                className="text-blue-300 hover:underline">{t.sheetPage} →</a>
                              <a href={sh.image_url as string} target="_blank" rel="noopener noreferrer"
                                className="text-blue-300 hover:underline">{t.sheetOriginal} →</a>
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    )}
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-neutral-500">{t.details}</summary>
                      <pre className="mt-1 overflow-x-auto text-xs text-neutral-400">{JSON.stringify({ args: s.args, data: s.data, error: s.error }, null, 2)}</pre>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {res.citations && res.citations.length > 0 && (
            <div className="mt-4 text-sm">
              <span className="text-neutral-400">{t.sources}</span>
              {res.citations.map((c) => (
                <a key={c.election} href={c.citation_url} target="_blank" rel="noopener noreferrer"
                  className="mr-3 text-blue-300 hover:underline">
                  {c.election_year}{t.citationSuffix}
                </a>
              ))}
            </div>
          )}
          {res.source && <p className="mt-2 text-xs text-neutral-500">{res.source}</p>}
        </div>
      )}
      <section className="mt-10">
        <h2 className="text-base font-semibold text-neutral-100">{t.howTitle}</h2>
        <p className="mt-1 text-sm text-neutral-400">{t.howIntro}</p>
        <div className="relative mt-3 overflow-hidden rounded-xl border border-white/10">
          <img src="/agent/sam-tally-example.jpg" alt={t.howAlt} className="block w-full" />
          {SAM_BOXES.map((b, i) => (
            <div key={i} className="pointer-events-none absolute border-2 border-teal-300/90"
              style={{
                left: `${b[0] * 100}%`, top: `${b[1] * 100}%`,
                width: `${(b[2] - b[0]) * 100}%`, height: `${(b[3] - b[1]) * 100}%`,
              }} />
          ))}
        </div>
        <p className="mt-2 text-xs text-neutral-500">{t.howCaption}</p>
      </section>
      <footer className="mt-10 space-y-1 border-t border-white/10 pt-4 text-xs text-neutral-500">
        <p>{t.neutrality}</p>
        <p>{t.builtFor}<a href="https://github.com/sechan9999/electoral-evidence-agent" target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline">{t.builtForLink}</a>.</p>
        <p>{t.verified}</p>
      </footer>
    </main>
  );
}
