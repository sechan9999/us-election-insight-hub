'use client';
import { useState } from 'react';

const TABS = [
  {
    src: '/map_2024.html',
    label: '2024 vote share',
    labelKo: '2024 득표율',
    summary:
      'Democratic vote share by county in the 2024 presidential election (3,104 counties, MEDSL). The diploma divide is visible: counties where more adults have a bachelor’s degree or higher vote more Democratic (r = +0.56).',
    summaryKo:
      '2024년 대선 카운티별 민주당 득표율 (3,104개 카운티, MEDSL). 학력 격차가 뚜렷합니다: 학사 이상 학위를 가진 성인의 비율이 높은 카운티일수록 민주당 득표율이 높습니다 (r = +0.56).',
  },
  {
    src: '/swing_map.html',
    label: '2020→2024 swing',
    labelKo: '2020→2024 스윙',
    summary:
      'Change in Democratic vote share from 2020 to 2024 by county (3,104 counties). The shift toward Republicans was broad: 87% of counties moved that way, by 1.6 points on average. The vote-choice component was negative in every education quintile (−0.7 to −1.3 points), and the turnout component was between −0.6 and +0.02 points.',
    summaryKo:
      '2020→2024년 카운티별 민주당 득표율 변화 (3,104개 카운티). 공화당 쪽 이동은 폭넓었습니다: 카운티의 87%가 그쪽으로 움직였고, 평균 이동 폭은 1.6%포인트입니다. 투표 선택 성분은 모든 교육 5분위에서 음수였고(−0.7~−1.3%포인트), 투표율 성분은 −0.6에서 +0.02%포인트 사이였습니다.',
  },
  {
    src: '/state_divide_map.html',
    label: 'Diploma divide by state',
    labelKo: '주별 학력 격차',
    summary:
      'Slope within each state: points of Democratic vote share per point of adults 25+ with a bachelor’s degree or higher (county regression controlling for income, race, age, density, population). National slope 0.73. Among states with at least 15 counties, strongest in CA (1.30), CO (1.27), NY (1.23); weakest in SD (0.07), LA (0.14), NE (0.21).',
    summaryKo:
      '주별 기울기: 25세 이상 인구 가운데 학사 이상 학위를 가진 사람의 비율이 1%포인트 높을 때 민주당 득표율이 몇 %포인트 높은지 나타냅니다 (소득, 인종, 연령, 밀도, 인구를 통제한 카운티 회귀). 전국 기울기는 0.73입니다. 카운티가 15개 이상인 주 가운데 가장 큰 곳은 CA (1.30), CO (1.27), NY (1.23), 가장 작은 곳은 SD (0.07), LA (0.14), NE (0.21)입니다.',
  },
  {
    src: '/group_maps.html',
    label: 'If only one group had voted',
    labelKo: '이 집단만 투표했다면',
    summary:
      'If only one group had voted: which party would have carried each state, for 18 groups (NBC News exit polls, SSRS The Voter Poll). 44 states observed; 6 states and small-group cells estimated (lighter shades). The diploma divide is the widest: white college graduates give Democrats 39 states, white voters without a degree only 4.',
    summaryKo:
      '이 집단만 투표했다면 어느 정당이 각 주를 가져갔을지 — 18개 집단 (NBC News 출구조사, SSRS The Voter Poll). 44개 주 실측, 6개 주와 작은 집단은 추정치 (옅은 색). 학력 격차가 가장 크다: 백인 대졸은 민주 39개 주, 백인 대졸 이하는 민주 4개 주.',
  },
];

export default function MapsClient() {
  const [tab, setTab] = useState(0);
  const [lang, setLang] = useState<'ko' | 'en'>('ko');
  const t = TABS[tab];
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#ffffff',
      }}
    >
      <div
        style={{
          padding: '10px 12px',
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          background: '#f4f4f5',
          borderBottom: '1px solid #e4e4e7',
          flexWrap: 'wrap',
        }}
      >
        {TABS.map((tb, i) => {
          const active = i === tab;
          return (
            <button
              key={tb.src}
              onClick={() => setTab(i)}
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                border: '1px solid',
                borderColor: active ? '#1d4ed8' : '#d4d4d8',
                background: active ? '#1d4ed8' : '#ffffff',
                color: active ? '#ffffff' : '#3f3f46',
                fontWeight: active ? 700 : 500,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              {lang === 'ko' ? tb.labelKo : tb.label}
            </button>
          );
        })}
        <button
          onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
          style={{
            marginLeft: 'auto',
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid #d4d4d8',
            background: '#ffffff',
            color: '#3f3f46',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          {lang === 'ko' ? 'English' : '한국어'}
        </button>
      </div>
      <div style={{ padding: '12px 16px', background: '#fafafa', borderBottom: '1px solid #e4e4e7' }}>
        <p style={{ margin: 0, fontSize: 14, color: '#3f3f46', maxWidth: 900 }}>
          {lang === 'ko' ? t.summaryKo : t.summary}
        </p>
      </div>
      <iframe src={t.src} style={{ flex: 1, border: 0, minHeight: '70vh' }} title="election map" />
    </main>
  );
}
