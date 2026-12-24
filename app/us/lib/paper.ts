// Bilingual content for the "Research" tab — the MPSA 2027 diploma-divide paper.
// Text and numbers follow the final paper, version 4 (2026-12-24), English and Korean.
// Status: accepted for MPSA 2027 (April 1–4, 2027, Chicago).

import type { Lang } from './i18n';

export type LText = { ko: string; en: string };
const tx = (ko: string, en: string): LText => ({ ko, en });
export const tr = (lang: Lang, t: LText): string => t[lang];

export const PAPER_HERO = {
  badges: [
    tx('MPSA 2027 채택', 'Accepted for MPSA 2027'),
    tx('84회 연례 컨퍼런스 · 시카고 · 2027년 4월 1–4일', '84th Annual Conference · Chicago · April 1–4, 2027'),
  ],
  section: tx('패널: The Politics of Place: Geography and Electoral Behavior', 'Panel: The Politics of Place: Geography and Electoral Behavior'),
  title: tx(
    '카운티 수준의 학력 격차: 교육, 소득, 그리고 2024년 미국 대통령 선거 스윙의 지리',
    'The Diploma Divide at the County Level: Education, Income, and the Geography of the 2024 U.S. Presidential Swing',
  ),
  author: tx('Heekyoung Chun · Sechan Tak', 'Heekyoung Chun and Sechan Tak'),
  lede: tx(
    '교육이 소득을 대신해 대통령 선거 투표를 가르는 핵심 요인이 됐다는 설명을 3,104개 카운티의 공개 자료로 검증한 논문입니다. 학력 격차는 2024년에 무엇이 움직였는지보다 두 정당의 표가 어디에 있는지를 훨씬 더 잘 설명합니다.',
    'A paper testing the claim that education has replaced income as the central socioeconomic divide in presidential voting, with open data for 3,104 counties. The diploma divide describes where the parties’ votes are far better than it describes what moved in 2024.',
  ),
};

export const PAPER_ABSTRACT = {
  heading: tx('초록', 'Abstract'),
  body: tx(
    '최근 미국 선거를 설명할 때 흔히 교육이 소득을 대신해 대통령 선거 투표를 가르는 핵심 사회경제 요인이 됐다고 말한다. 이것이 “학력 격차”이다. 이 논문은 공개되고 재현할 수 있는 자료로 이 설명을 카운티 수준에서 검증한다. MIT Election Data and Science Lab(이하 MEDSL)의 카운티 개표 결과와 American Community Survey(이하 ACS)의 인구 통계를 묶어 3,104개 카운티를 분석한다. 교육은 25세 이상 인구 가운데 학사 이상 학위를 가진 사람의 비율로 잰다.\n\n결과는 네 가지이다. 첫째, 2020년에서 2024년까지의 오른쪽 이동은 폭넓었다. 카운티의 87%가 공화당 쪽으로 움직였고, 평균 이동 폭은 1.6%포인트이다. 둘째, 2024년 투표는 소득보다 교육이 더 잘 예측한다. 민주당 득표율과의 상관계수는 교육이 r = +0.56이고 가구 소득 중앙값이 +0.29이다. 인종, 연령, 밀도, 인구, 주를 통제하면 학위를 가진 성인이 1%포인트 많을 때 민주당 득표율이 0.73%포인트 높다(95% 신뢰구간 [0.64, 0.83], 주 단위로 묶은 군집 표준오차). 이때 소득 계수는 음수로 바뀐다. 셋째, 교육은 2020–2024년 스윙을 약하게만 예측한다(계수 +0.017). 그런데도 수준의 기울기가 가파른 이유는 2000년 이후 개표 결과에서 드러난다. 기울기는 2000년에 0에 가까웠고 주로 2000–2008년과 2012–2020년에 만들어졌다. 2020–2024년에 더해진 몫은 현재 크기의 약 2%이다. 넷째, 기울기는 표본오차로 설명할 수 있는 정도보다 더 크게 주마다 다르다. 다만 기울기가 가장 가파른 주들의 순위는 불확실하다.\n\n이 결과는 교육을 더 좁게 재도, 도시·농촌 코드를 넣어도 유지된다. 학력 격차는 2024년에 무엇이 움직였는지보다 두 정당의 표가 어디에 있는지를 훨씬 더 잘 설명한다. 모든 추정치는 개별 유권자가 아니라 장소에 관한 것이다.',
    'A common account of recent American elections holds that education has replaced income as the central socioeconomic divide in presidential voting, the “diploma divide.” This paper tests that account at the county level with open, reproducible data. We combine county returns from the MIT Election Data and Science Lab (MEDSL) with American Community Survey (ACS) demographics for 3,104 counties, and measure education as the share of adults 25 and older with a bachelor\'s degree or higher.\n\nWe report four findings. First, the shift to the right from 2020 to 2024 was broad: 87 percent of counties moved toward the Republicans, by 1.6 points in the average county. Second, education is the stronger predictor of the 2024 vote. It correlates with Democratic share at r = +0.56, against +0.29 for median household income. With race, age, density, population, and state held constant, one more point of adults with a degree goes with 0.73 more points of Democratic share (95% CI [0.64, 0.83], clustered by state), while income turns negative. Third, education predicts the 2020–2024 swing only weakly (coefficient +0.017). Returns since 2000 show why the level is nonetheless steep: the gradient was near zero in 2000 and was built mainly in 2000–2008 and 2012–2020, while 2020–2024 added about 2 percent of its present size. Fourth, the slope varies across states by more than sampling error can explain, though the ranking of the steepest states is uncertain.\n\nThe results hold on a narrower measure of education and with rural–urban codes. The diploma divide describes where the parties\' votes are far better than it describes what moved in 2024. All estimates are about places, not individual voters.',
  ),
};

export const PAPER_FINDINGS = {
  heading: tx('네 가지 결과', 'Four findings'),
  items: [
    {
      n: '1',
      title: tx('오른쪽 이동은 폭넓었다', 'The shift to the right was broad'),
      body: tx(
        '2020년에서 2024년 사이에 카운티의 87%가 공화당 쪽으로 움직였습니다. 평균 이동 폭은 1.6%포인트입니다.',
        'Between 2020 and 2024, 87 percent of counties moved toward the Republicans, by 1.6 points in the average county.',
      ),
    },
    {
      n: '2',
      title: tx('교육 r = +0.56, 소득 r = +0.29', 'Education r = +0.56, income r = +0.29'),
      body: tx(
        '인종, 연령, 밀도, 인구, 주를 통제하면 학사 이상 학위를 가진 성인이 1%포인트 많을 때 민주당 득표율이 0.73%포인트 높습니다. 이때 소득 계수는 음수로 바뀝니다.',
        'With race, age, density, population, and state held constant, one more point of adults with a bachelor’s degree or higher goes with 0.73 more points of Democratic share. Income turns negative.',
      ),
    },
    {
      n: '3',
      title: tx('교육은 2024년 스윙을 약하게만 예측한다', 'Education predicts the 2024 swing only weakly'),
      body: tx(
        '스윙의 교육 계수는 +0.017입니다. 기울기는 주로 2000–2008년과 2012–2020년에 만들어졌고, 2020–2024년에 더해진 몫은 현재 크기의 약 2%입니다.',
        'The swing coefficient is +0.017. The gradient was built mainly in 2000–2008 and 2012–2020, and 2020–2024 added about 2 percent of its present size.',
      ),
    },
    {
      n: '4',
      title: tx('기울기는 주마다 다르다', 'The slope varies across states'),
      body: tx(
        '카운티가 15개 이상인 주 가운데 기울기는 캘리포니아(1.30), 콜로라도(1.27), 뉴욕(1.23)에서 가장 크고 사우스다코타(0.07), 루이지애나(0.14), 네브래스카(0.21)에서 가장 작습니다. 가장 가파른 주들의 순위는 불확실합니다.',
        'Among states with at least 15 counties, slopes are steepest in California (1.30), Colorado (1.27), and New York (1.23), and weakest in South Dakota (0.07), Louisiana (0.14), and Nebraska (0.21). The ranking of the steepest states is uncertain.',
      ),
    },
  ],
};

export const PAPER_METHODS = {
  heading: tx('데이터와 방법', 'Data & methods'),
  items: [
    tx('MIT Election Data and Science Lab(MEDSL) 카운티 대통령 선거 개표 결과, 2000–2024년', 'MIT Election Data and Science Lab (MEDSL) county presidential returns, 2000–2024'),
    tx('미국 인구조사국 ACS 2022년 5개년 추정치 (교육, 소득, 인종, 연령, 인구)', 'U.S. Census Bureau ACS 2022 five-year estimates (education, income, race, age, population)'),
    tx('교육 지표: 25세 이상 인구 가운데 학사 이상 학위를 가진 사람의 비율', 'Education measure: share of adults 25 and older with a bachelor’s degree or higher'),
    tx('3,104개 카운티, 48개 주와 워싱턴 D.C. (알래스카와 코네티컷은 표본에 없음)', '3,104 counties in 48 states and DC (Alaska and Connecticut are not in the matched sample)'),
    tx('OLS 회귀, 주 고정효과, 주 단위로 묶은 군집 표준오차', 'OLS with state fixed effects and standard errors clustered by state'),
  ],
  note: tx(
    '모든 추정치는 개별 유권자가 아니라 장소에 관한 것입니다. 졸업자가 많은 카운티가 민주당에 투표한다고 해서 졸업자가 민주당에 투표한다고 할 수는 없습니다.',
    'All estimates are about places, not individual voters. That counties with many graduates vote Democratic does not by itself show that graduates vote Democratic.',
  ),
};

export const PAPER_KEYWORDS = {
  heading: tx('키워드', 'Keywords'),
  body: tx(
    '2024년 대통령 선거; 학력 격차; 카운티 수준 분석; 선거 지리; 투표 스윙; 교육; 소득; 공개 자료; 데이터 시각화',
    '2024 presidential election; diploma divide; county-level analysis; electoral geography; vote swing; education; income; open data; data visualization',
  ),
};

export const PAPER_CTA = {
  heading: tx('인터랙티브 지도로 보기', 'Explore the interactive maps'),
  body: tx(
    '논문의 지도 세 가지를 직접 살펴보세요. 2024년 민주당 득표율, 2020–2024년 카운티 스윙, 주별 학력 격차입니다.',
    'Explore the paper’s three maps: 2024 Democratic vote share, the 2020–2024 county swing, and the diploma divide by state.',
  ),
  button: tx('지도로 보기', 'View the maps'),
};

export const PAPER_FOOTER = tx(
  '이 페이지는 2026년 12월 24일 최종본(V4)을 따릅니다. 논문은 MPSA 2027에 채택되어 2027년 4월에 발표할 예정입니다. 본 연구는 비당파적이며, 특정 정당이나 후보를 지지하지 않습니다.',
  'This page follows the final version (V4) of December 24, 2026. The paper was accepted for MPSA 2027 and will be presented in April 2027. This research is nonpartisan and endorses no party or candidate.',
);
