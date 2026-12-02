// Republished with the author's permission.
// 강세진, 「The Plan : 민주주의 깨트리기」
// 새로운 사회를 여는 연구원 이슈진단 160호, 2017년 4월 18일.
// Original article: https://saesayon.org/2017/04/18/20639/
// Full report PDF (figures and tables): https://saesayon.org/wp-content/uploads/2017/04/issue160.pdf
// The prose below follows the original PDF as the source of truth. The
// figures are film stills and graphics, so they are shown here as captioned
// placeholders that point to the original PDF; tables 1, 3 and 4 are
// reproduced in full, table 2 is an excerpt (the full 251-district table is
// in the PDF). Line-break artifacts from the PDF text layer were cleaned;
// wording was not changed.
import type { Metadata } from 'next';

const ORIGINAL_URL = 'https://saesayon.org/2017/04/18/20639/';
const ORIGINAL_PDF =
  'https://saesayon.org/wp-content/uploads/2017/04/issue160.pdf';

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL('https://app.ohmycodellc.com'),
    title:
      '강세진 연구위원, 「The Plan : 민주주의 깨트리기」 — 새사연 이슈진단 160호 (재게시)',
    description:
      '저자의 동의를 받아 재게시합니다. 새로운 사회를 여는 연구원 이슈진단 160호(2017.4.18)에 처음 발표된 강세진 연구위원의 글 전문.',
    alternates: {
      canonical: 'https://app.ohmycodellc.com/kr/competition/kang-sejin',
      languages: {
        ko: 'https://app.ohmycodellc.com/kr/competition/kang-sejin',
        en: 'https://app.ohmycodellc.com/en/competition/kang-sejin',
      },
    },
  };
}

function Figure({ caption }: { caption: string }) {
  return (
    <figure className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-neutral-400">
      {caption}
      <br />
      <a
        href={ORIGINAL_PDF}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-blue-300 hover:underline"
      >
        그림 원본은 새사연 PDF에서 확인 →
      </a>
    </figure>
  );
}

export default function KangSejinArticlePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <p className="text-sm">
        <a
          href="/kr/competition"
          className="font-medium text-blue-300 hover:underline"
        >
          ← 대회 페이지로 돌아가기
        </a>
      </p>

      <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 text-sm leading-relaxed text-neutral-300">
        <p>
          <strong className="text-neutral-100">재게시.</strong> 이 글은 저자
          강세진 연구위원의 동의를 받아 새로운 사회를 여는 연구원에 처음
          발표된 원문을 재게시합니다. 저자명, 최초 발행처, 새사연 원문 링크를
          함께 밝힙니다.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>저자: 강세진 연구위원 (2017년 당시 새사연 이사)</li>
          <li>
            최초 발행처: 새로운 사회를 여는 연구원, 이슈진단 160호, 2017년
            4월 18일
          </li>
          <li>
            원문:{' '}
            <a
              href={ORIGINAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-300 hover:underline"
            >
              saesayon.org/2017/04/18/20639/
            </a>
          </li>
          <li>
            전문 PDF(표·그림 포함):{' '}
            <a
              href={ORIGINAL_PDF}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-300 hover:underline"
            >
              issue160.pdf
            </a>
          </li>
        </ul>
        <p className="mt-2 text-neutral-400">
          이 글은 2017년에 발표된 강세진 연구위원의 글입니다. 컴피티션의 주제는 이 글의
          해석이 아니라, 원본 자료로 직접 계산하고 검증하는 것입니다.
        </p>
      </div>

      <h1 className="mt-8 text-3xl font-bold leading-snug">
        이슈진단(160) The Plan : 민주주의 깨트리기
      </h1>
      <p className="mt-2 text-sm text-neutral-400">
        강세진 연구위원 | 2017년 4월 18일 | 새로운 사회를 여는 연구원
      </p>

      <p className="mt-6 leading-relaxed text-neutral-300">
        이 보고서는 영화 ‘더 플랜’에 대한 내용을 다시 논의하여 풀어 쓴
        것입니다. 강한 스포일러가 있으니, 영화를 보시지 않은 분들은 주의하시기
        바랍니다. 영화는 유튜브에서 보실 수 있습니다.{' '}
        <a
          href="http://www.youtube.com/watch?v=aGGikPMNn2w"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-blue-300 hover:underline"
        >
          www.youtube.com/watch?v=aGGikPMNn2w
        </a>{' '}
        또한 보고서에는 그림과 표가 다수 포함되어 있습니다. 이미지는 하단
        보고서 링크를 통해 다운받으실 수 있습니다.
      </p>

      <h2 className="mt-10 text-xl font-bold">정상적 상황</h2>
      <p className="mt-4 leading-relaxed text-neutral-300">
        영화 ‘더 플랜(The Plan)’은 주의주장이 아니라 비정상적인 확률에 대한
        내용을 다루고 있다. 따라서 영화를 이해하려면 정상성(normality)에 대해
        알고 있어야 한다. 그래서 최대한 상식선에서 정상성에 대해
        논의해보았다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        검은 색 상자에 0이라고 적힌 녹색 알갱이 500개, 1이라고 적힌 빨간색
        알갱이 500개가 무작위(無作爲)로 섞여 있다고 가정해보자(그림 1). 무작위로
        섞여 있다는 것은 알갱이를 상자에 집어넣은 사람도 두 종류의 알갱이가
        어떻게 섞여 있는지, 즉 어느 부분에 녹색이 많은지 적은지 알 수 없다는
        것을 의미한다. 달리 표현하면 일일이 알갱이를 확인하지 않고서는 특정
        색의 알갱이를 뽑아낼 수 없다는 것을 뜻한다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        이 상자에 알갱이 30개를 담을 수 있는 그릇을 넣어 눈을 가린 채 무작위로
        알갱이 30개를 뽑아내는 상황을 가정해보자. 이 때 뽑아낸 알갱이 중에서
        1이라고 적힌 빨간색 알갱이의 개수는 몇 개여야 정상일까? 상자 안에
        빨간색과 녹색의 알갱이가 서로 500개 씩 같으니, 30개를 무작위로 뽑아내면
        빨간색 구슬이 15개 정도 나오는 것이 정상적일 것이고, 하나도 안 나오는
        것은 매우 비정상적일 것이다. 수학적으로는 이 ‘15개’라는 값을 ‘뽑아낸
        30개 알갱이 중 빨간색 알갱이의 개수에 대한 기대값’이라고 한다. 좀 더
        수학적으로 표현하면 빨간색 알갱이가 뽑힐 확률의 기대값이 0.5 또는
        50%(=30÷15)라고 할 수도 있다.
      </p>
      <Figure caption="그림 1. 무작위로 섞여 있는 1천 개의 알갱이에서 무작위로 30개 뽑아내기" />
      <p className="mt-4 leading-relaxed text-neutral-300">
        기대값이 15개라는 것은 뽑아낸 30개 중 빨간색 알갱이가 반드시 15개여야
        한다는 것을 뜻하는 것이 아니다. 13개 일수도 있고, 17개 일수도 있지만,
        무수히 반복해서 시도했을 때 평균값이 15개일 것으로 기대된다는
        의미이다. 실제로 1천 개의 알갱이 중에서 무작위로 30개의 알갱이
        뽑아내는 실험을 해보면 &lt;그림 2&gt;와 같은 결과가 나온다. (※ 물론
        실험할 때마다 수치는 달라질 것이다.)
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        처음 10번 시도했을 때 빨간색 알갱이가 15개 뽑힌 것은 1회였으며(10%),
        20번 시도했을 때도 1회(5%), 40번 시도했을 때는 3회(7.5%), 100번
        시도했을 때는 8회(8%)였다. 15개가 뽑힌 경우가 너무 적어서 의아할 수도
        있을 것이다. 하지만 빨간색 알갱이가 뽑히는 평균적 개수를 구해보면 10번
        시도했을 때 15.8개, 20번 시도했을 때 15.55개, 40번 시도했을 때 14.93개,
        100번 시도했을 때 15.21개이다. 즉 평균값은 기대값인 ‘15개’와 유사하다.
        10번밖에 시도하지 않았을 때에도 평균값이 ‘15개’에 근접했다는 것을
        유념해서 볼 필요가 있다. 이처럼 각각의 결과를 평균한 값이 기대값에
        수렴하는 경우 확률적으로 ‘정상적’이라고 볼 수 있다. 달리 표현하면
        어떠한 의도나 작위(알갱이의 색상을 확인하거나, 상자안의 알갱이 분포를
        미리 알고 있거나 등)가 존재하지 않는 상황을 의미한다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        지금까지 논의한 것을 다시 정리하면 상자 안에 있는 빨간색 알갱이의 비율
        50%는, 무작위로 몇 개의 알갱이를 상자에서 뽑았을 때 그 중에서 빨간색
        알갱이가 섞여있을 확률의 기대값이며, 이는 뽑을 때마다 빨간색 알갱이가
        50%라는 의미가 아니라, 모든 결과를 평균하였을 때 빨간색 알갱이의 비율이
        50%에 근접한다는 의미이다. 실제로 기대값과 모든 결과의 평균이
        유사하다면 정상적인 상황이라 할 수 있다.
      </p>
      <Figure caption="그림 2. 1천 개의 알갱이에서 무작위로 30개를 뽑아낼 때 빨간색 알갱이 개수 별 빈도수" />
      <p className="mt-4 leading-relaxed text-neutral-300">
        좀 더 현실적인 예를 들자면, 빵 한 덩어리에서 무작위로 한 조각을
        떼어내어 설탕의 함량을 측정한다고 가정할 때, 각 조각의 설탕비율은 빵
        전체의 설탕비율과 다를 수 있지만, 각 조각의 설탕비율을 평균하면 빵
        전체의 설탕비율과 유사하다는 것이다. 만약 설탕비율의 기대값과 떼어낸
        조각의 평균값이 많이 다르다면 빵을 만드는 과정에서 설탕이 제대로 섞이지
        않게 반죽된, 즉 비정상적인 빵이거나 설탕이 많은 부분(혹은 적은 부분)만
        의도적으로 떼어내었기 때문일 것이다. 쉽게 이해하자면 부분의 특성을
        모아서 평균을 내면 전체의 특성과 유사해지는 것이 정상이다.
      </p>

      <h2 className="mt-10 text-xl font-bold">2012년 개표결과 수치의 비정상성</h2>
      <p className="mt-4 leading-relaxed text-neutral-300">
        영화 ‘더 플랜’의 문제제기를 제대로 이해하려면 선관위의 개표 과정을
        간략하게라도 이해할 필요가 있다. 투표가 종료되면, ①투표함을 개표소로
        이동시키고, ②개표소 위원장의 개함선언과 동시에 개함부에서 투표함을
        개봉하고 투표지를 정리한다. ③정리된 투표지는 투표지분류기운영부에서
        분류기로 각 후보별로 분류된다. ④분류기에서 각 후보별로 100장(또는
        200장, 300장) 단위로 분류된 투표지는 심사집계부로 넘겨져 어느 후보에게
        투표되었는지 집계되고, 개표상황표가 작성된다. ⑤집계된 투표지와
        개표상황표는 선관위위원석으로 넘겨져서 각 위원의 확인(※다른 후보의
        투표지가 섞이지는 않았는지 훑어보는 수준)을 거친 후 이상이 없을 경우
        위원들의 서명을 거쳐 집계결과가 최종적으로 공표되고 중앙선관위에
        후보별 득표내용이 송출된다. 이때 개표상황표는 게시판에 공고된다. 이로써
        한 투표함의 개표절차가 마무리된다. 그리고 각 과정은 언제 마무리되었는지
        정확하게 시각이 기록된다.
      </p>
      <Figure caption="그림 3. 투표지가 제대로 분류되었는지 육안으로 확인하는 방법" />
      <Figure caption="그림 4. 투표지분류기의 형태(좌상단에 미분류표 홈이 보인다)" />
      <p className="mt-4 leading-relaxed text-neutral-300">
        영화를 보면 위 과정이 진행되는 순서가 서로 맞지 않는 등의 이상한 사례가
        많다는 것이 지적되고 있다. 하지만 이런 문제는 기록된 시각에 오류가
        있었을 수도 있으므로 합리적 의심을 제기하는 수준 이상의 검증은 어렵다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        명백히 비정상적이라고 통계적으로 검증할 수 있는 문제는 투표함 속
        투표지의 일부분인 미분류표, 즉 기계가 누구에게 투표했는지 확인하기
        어렵다고 ‘토해낸’ 투표지에서 발생한다. 2012년 대선 당시 미분류표는
        3.6%(1,111,165표)였으며, 이 중 심사집계부에서 꼼꼼한 육안 검수를
        거쳐서 최종적으로 무효표가 된 것은 0.3%(112,360표)에 불과하였다.
        분류기가 정상적인 투표지 1백만 표를 인식하지 못한 것이다. 물론 기계의
        성능이 떨어져서 그럴 수 있다. 3%에 해당하는 멀쩡한 미분류표 문제는 잠시
        접어두고 통계적인 문제를 논의하자면 다음과 같다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        앞서 정상적인 상황에서 전체에서 떼어낸 부분들의 특성을 평균하면 전체의
        특성(즉, 기대값)과 유사하여야 함을 논의하였다. 이를 고려하자면 미분류표
        중 최종적으로 정상표로 분류된 뭉치들에서 특정 후보의 득표율을 평균하면
        해당 투표지가 포함되어 있었던 투표함에서 그 후보가 득표한 비율(즉,
        기대값)과 유사하여야 한다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        또는 투표함에 들어있는 투표지가 개함부에서 정리되는 과정에서
        비정상적(특정 부분에 특정 후보를 찍은 투표지가 몰려 있는 상황, 후보별로
        투표지가 정리되어 있는 상황 등)으로 바뀌었을 수도 있는데, 이 경우에는
        미분류표 뭉치들에서 특정 후보의 득표율은 해당 투표지가 포함되어 있었던
        투표함에서 그 후보가 득표한 비율과 통계적으로 연관성이 없는 수치가
        도출되어야 한다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        간단히 정리하자면, 미분류표에서 집계된 득표율은 전체 득표율과 서로
        비슷하거나 전혀 연관이 없는 숫자로 나와야 통계적으로 ‘정상’이다.
        개함부에서 투표지를 후보순으로 간추리는 등의 어떤 의도적 행위가
        없었다면 당연히 미분류표에서 건져낸 득표율과 전체 득표율은 서로
        비슷하여야 정상이다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        2012년 대선 개표기록에서 분류표(※투표지분류기에서 정상이라고 분류한
        것)와 비분류표의 득표율은 다음(표 1)과 같다. 박근혜 후보의 득표율의 경우
        51.48% 대 52.79%이므로 큰 차이가 없다. 이상한 점은 문재인 후보의
        득표율이 48.16% 대 35.77%로 미분류표에서 현격하게 낮아졌다는 것이다.
        제작진은 이에 의심을 품고 전문가의 도움을 받아 개표기록의 정상성에 대한
        통계적 검증을 시도하였다.
      </p>

      <p className="mt-6 text-sm font-semibold text-neutral-200">
        &lt;표 1&gt; 분류표와 미분류표에서 득표율 기록
      </p>
      <table className="mt-2 w-full border-collapse text-sm text-neutral-300">
        <thead>
          <tr className="border-b border-white/15 text-left">
            <th className="py-2 pr-2 font-semibold"></th>
            <th className="py-2 pr-2 font-semibold">분류표 득표율</th>
            <th className="py-2 pr-2 font-semibold">미분류표 득표율</th>
            <th className="py-2 font-semibold">득표율 차이(분류 - 미분류)</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-white/10">
            <td className="py-2 pr-2">박근혜</td>
            <td className="py-2 pr-2">51.48%</td>
            <td className="py-2 pr-2">52.79%</td>
            <td className="py-2">-1.31%</td>
          </tr>
          <tr className="border-b border-white/10">
            <td className="py-2 pr-2">문재인</td>
            <td className="py-2 pr-2">48.16%</td>
            <td className="py-2 pr-2">35.77%</td>
            <td className="py-2">12.39%</td>
          </tr>
          <tr>
            <td className="py-2 pr-2">득표율 차이 (박 - 문)</td>
            <td className="py-2 pr-2">3.32%</td>
            <td className="py-2 pr-2">17.02%</td>
            <td className="py-2"></td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-xs leading-relaxed text-neutral-500">
        ※ 수치는 영화에서 인용한 것입니다. 제작자 측은 선관위에 자료공개를
        요청하여 각 개표소별 자료를 취합한 후 수치를 계산하였다고 합니다.
      </p>

      <p className="mt-6 leading-relaxed text-neutral-300">
        ① 먼저 다음과 같이 DB를 구성하여 상대적 득표율(K)을 구한다. &lt;표
        2&gt; 통계적 검증을 위한 DB 구성
      </p>
      <p className="mt-6 text-sm font-semibold text-neutral-200">
        &lt;표 2&gt; 통계적 검증을 위한 DB 구성 (일부 발췌 — 251개 개표소 전체는
        원문 PDF에서 확인)
      </p>
      <table className="mt-2 w-full border-collapse text-sm text-neutral-300">
        <thead>
          <tr className="border-b border-white/15 text-left">
            <th className="py-2 pr-2 font-semibold">개표소</th>
            <th className="py-2 pr-2 font-semibold">박근혜(P1)</th>
            <th className="py-2 pr-2 font-semibold">문재인(M1)</th>
            <th className="py-2 pr-2 font-semibold">박근혜(P2)</th>
            <th className="py-2 pr-2 font-semibold">문재인(M2)</th>
            <th className="py-2 font-semibold">K=(P2/M2)/(P1/M1)</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['서울 성동구', '86,412', '93,598', '2,243', '1,631', '1.49'],
            ['부산 금정구 …', '95,025', '58,837', '2,530', '1,040', '1.51'],
            ['경기 군포시', '77,673', '91,361', '2,738', '2,294', '1.40'],
            ['경기 김포시', '83,057', '70,336', '3,319', '1,894', '1.48'],
            ['경기 남양주', '160,389', '152,755', '5,932', '3,834', '1.47'],
            ['경기 소사구', '61,075', '70,710', '1,763', '1,329', '1.54'],
            ['경기 오정구', '46,948', '54,826', '1,745', '1,323', '1.54'],
            ['경기 원미구', '114,382', '137,157', '3,127', '2,707', '1.39'],
            ['경기 분당구', '156,328', '137,280', '4,209', '3,014', '1.23'],
            ['경기 수정구 …', '58,582', '71,075', '3,719', '3,221', '1.40'],
            ['강원 강릉시', '79,489', '40,122', '2,994', '941', '1.61'],
            ['강원 고성군', '10,904', '5,229', '997', '431', '1.11'],
            ['강원 원주시', '99,485', '71,028', '2,947', '1,380', '1.52'],
            ['강원 삼척시', '26,514', '13,053', '1,054', '295', '1.76'],
            ['강원 속초시', '27,619', '16,323', '918', '304', '1.76'],
            ['강원 양구군', '7,675', '4,434', '369', '137', '1.56'],
            ['강원 양양군 …', '11,151', '5,300', '382', '147', '1.24'],
            ['전남 신안군', '2,479', '20,136', '236', '1,275', '1.50'],
          ].map((row) => (
            <tr key={row[0]} className="border-b border-white/10">
              {row.map((cell, i) => (
                <td key={i} className="py-2 pr-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs leading-relaxed text-neutral-500">
        ※ 수치는 영화에서 인용한 것입니다. 화면상 수치를 옮겨 적은 것이라 잘못
        기입된 것이 있을 수 있으며, 전체 자료를 확인하지는 못하였습니다.
      </p>

      <p className="mt-6 leading-relaxed text-neutral-300">
        ② 정상적인 상황에서 부분의 득표율은 전체의 득표율과 같을 것이
        기대되므로 상대적 득표율(K)의 평균은 1에 수렴하여야 한다. 하지만
        놀랍게도 상대적 득표율은 1.5에 수렴하고 있다. 화면에 공개된 위의 자료를
        바탕으로 P2/M2를 y라 두고, P1/M1을 x라 하여 y=K⋅x + b의 계수값(K)을
        추정하면(그림 5), K의 추정치는 1.47이다. 반올림하면 1.5이다. 조정된
        결정계수(R-Squared)는 87%(※ 회귀모형으로 설명되는 변량이 87%)인데,
        아마도 모든 자료를 넣어서 분석하면 결정계수가 훨씬 높아질 것으로
        여겨진다. 이는 투표지분류기가 미분류표를 작위적으로 토해냈다는, 즉
        문재인 후보에 비해 박근혜 후보의 상대적 득표율을 1.5배가 되도록
        걸러냈다는 “강력한 증거”이다.
      </p>
      <Figure caption="그림 5. 상대적 득표율(K) 추정(회귀분석) 결과" />
      <p className="mt-4 leading-relaxed text-neutral-300">
        그렇다면 남는 의문은 ‘누가, 왜 이런 조작을 하였을까’이다. 어차피 총
        득표는 분류표에 미분류표에서 추가로 확인된 표를 합쳐서 내는 것이므로
        ‘분류표가 정상적으로 분류’되었다면 결과가 달라지지 않는다. 어차피
        미분류로 빠졌던 표가 다시 돌아온 것이기 때문이다. 즉 왜 이런 짓을
        했는지는 정확한 감사나 수사를 통해 범인을 잡지 않으면 확인할 길이 없다.
      </p>

      <p className="mt-6 leading-relaxed text-neutral-400">
        ※ 지금부터의 논의는 합리적 의심 또는 가설이며 그 진위는 충분한 해명,
        감찰, 수사 등을 통해 반드시 밝혀져야 한다고 여겨진다.
      </p>

      <h2 className="mt-10 text-xl font-bold">가설1: 단순한 장난? 의도적 훼방?</h2>
      <p className="mt-4 leading-relaxed text-neutral-300">
        이 가설은 분류기가 ‘분류표는 정상적으로 분류’하였을 것이라고 가정할
        때의 가설이다. 앞서 지적하였듯이, 이럴 경우 어차피 정상적으로 득표하였을
        표가 미분류로 갔다가 다시 돌아오는 것이므로 선거결과에 영향을 주지
        않는다. 다만, 앞서 살펴보았듯이 미심쩍은 수치를 투표기록에 만들어낼
        뿐이다. 왜 이런 짓을 했는지는 알 수 없으나 일단 두 가지 경우를
        상상해보았다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        ① 자신의 해킹능력을 시험해보고자 하는 자가 장난삼아 선거관리시스템에
        잠입하여 투표분류기를 조작하였을 수 있다. 그렇게 남겨진 이상한 기록으로
        인해, 제작진이 4년이란 시간을 매달린 것처럼, 많은 사람들이 우왕좌왕하는
        모습을 즐기고, 자신이 새긴 ‘1.5’라는 숫자를 전리품처럼 여기고 있을지
        모른다. 아마도 선관위 입장에서는 이런 경우가 그나마 다행스러울 것이다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        ② 사회적 혼란을 야기하여 전반적인 선거시스템에 대한 불신을 만들어 내기
        위한 의도적인 공작일 수 있다. 선관위 시스템에 대한 디도스 공격 및 해킹
        시도, 불법댓글 공작과 같은 연장선일 것이다. 아무도 선거결과에 승복할 수
        없는 상황을 만드는 것이 목표일 텐데, 이런 상황에서 이익을 보는 자가
        누구일지가 궁금하다. 일각에서는 ‘북한 개입설’을 흘리기 딱 좋은 가설일지도
        모르겠다.
      </p>

      <h2 className="mt-10 text-xl font-bold">
        가설2: 당선을 명확히 하거나, 당락을 바꾸기 위한 공작
      </h2>
      <p className="mt-4 leading-relaxed text-neutral-300">
        투표지분류기를 해킹하여 정상표를 미분류표로 돌릴 수 있는 기술을 얻었다면,
        분류표를 엉뚱하게 분류하도록, 즉 특정후보의 분류표에 무효표나 다른
        후보의 표를 섞도록 하는 것도 가능하다. 이 경우 모든 투표함을 열어 다시
        검표하지 않는 이상 실제 투표가 어떻게 이루어졌는지, 누가 얼마나
        득표했는지 확인하기 어렵다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        ① 분류표에 미분류표로 뺀 각 후보자의 투표지 수만큼 무효표를 섞은 경우가
        있을 수 있다. 이 경우, 미분류표로 분류되었던 정상 투표지 1.1백만 표에
        비례하여 박근혜 후보는 52.79%인 53만 표, 문재인 후보는 35.77%인 36만
        표를 더 얻게 된 셈이다. 그런데 양 후보의 득표 차이가 공식적으로 108만
        표 정도였으므로 이런 공작을 통해 당락이 바뀌지는 않는다. 조작되지
        않았을 때에 비해 득표 차이가 17만 표 가량 증가했을 뿐이기 때문이다.
        물론 박빙의 대결이 예상되는 상황에서 이 정도 수치가 결코 적은 것은
        아니다. 하지만 1백만 표, 즉 3%에 이르는 투표지가 무효표여야 가능한
        방법인데 실제로 이렇게 많은 무효표가 존재할 수 있는지는 의문이다.
      </p>
      <p className="mt-6 text-sm font-semibold text-neutral-200">
        &lt;표 3&gt; 분류표에 미분류표 득표수에 해당하는 무효표를 섞는 조작이
        이뤄졌을 경우
      </p>
      <table className="mt-2 w-full border-collapse text-sm text-neutral-300">
        <thead>
          <tr className="border-b border-white/15 text-left">
            <th className="py-2 pr-2 font-semibold"></th>
            <th className="py-2 pr-2 font-semibold">공식적 득표(①)</th>
            <th className="py-2 pr-2 font-semibold">미분류표 득표율</th>
            <th className="py-2 pr-2 font-semibold">무효표 중 추가된 득표(②)</th>
            <th className="py-2 font-semibold">실제 득표(①-②)</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-white/10">
            <td className="py-2 pr-2">박근혜</td>
            <td className="py-2 pr-2">15,773,128</td>
            <td className="py-2 pr-2">52.79%</td>
            <td className="py-2 pr-2">527,269</td>
            <td className="py-2">15,245,859</td>
          </tr>
          <tr className="border-b border-white/10">
            <td className="py-2 pr-2">문재인</td>
            <td className="py-2 pr-2">14,692,632</td>
            <td className="py-2 pr-2">35.77%</td>
            <td className="py-2 pr-2">357,273</td>
            <td className="py-2">14,335,359</td>
          </tr>
          <tr>
            <td className="py-2 pr-2">득표율 차이 (박 - 문)</td>
            <td className="py-2 pr-2">1,080,496</td>
            <td className="py-2 pr-2"></td>
            <td className="py-2 pr-2"></td>
            <td className="py-2">910,500</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-xs leading-relaxed text-neutral-500">
        ※ 득표차이 변화 : 1,080,496표 - 910,500표 = 169,996표
      </p>
      <p className="mt-6 leading-relaxed text-neutral-300">
        ② 분류표에 다른 후보의 투표지를 섞은 경우가 있을 수 있다. 전통적인
        부정선거 수법인, 이른바 혼표(混投)이다. 이런 공작이 이뤄졌을 경우 실제로
        누가 얼마나 득표했는지 확인하려면 개표를 다시 하는 것 이외에 달리
        방법이 없다. 물론 이 방법을 적용하면 들킬 위험이 있다. 그래서 후보자의
        투표지를 적절하게 섞어야 한다. 너무 많이 섞으면 육안으로 확인하는
        과정에서 혼표가 드러날 것이기 때문이다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        공표된 후보자별 득표로 맞추기 위해 얼마나 많은 혼표를 섞어야 할지
        시나리오별로 추정해보면 &lt;표 4&gt;와 같다. 만약, 실제로 박근혜 후보가
        60% 정도의 득표를 했는데 공표한 수치로 맞춘 것이라면 박근혜 후보의
        투표지 259만 표를 문재인 후보 쪽으로 섞어야 한다. 이렇게 되면 문재인
        후보 쪽 투표지 5장 중 1장(18.1%)이 박근혜 후보의 투표지일 것이므로
        발각되지 않을 수 없다. 물론 박근혜 후보가 더 많은 득표를 한 것으로
        공표된 선거이므로 문재인 후보 쪽에 혼표가 있을 것으로 가정하는
        시나리오는 큰 의미가 없다.
      </p>
      <Figure caption="그림 6. 투표지분류기에서 발생한 혼표(영화 속 시뮬레이션) — ※ 박근혜 후보 분류 홈에 문재인 후보의 투표지가 들어있다!" />
      <p className="mt-6 text-sm font-semibold text-neutral-200">
        &lt;표 4&gt; 분류표에 다른 후보자의 투표지를 섞을 경우 혼표비율 추정
        (단위 : 만 표)
      </p>
      <table className="mt-2 w-full border-collapse text-sm text-neutral-300">
        <thead>
          <tr className="border-b border-white/15 text-left">
            <th className="py-2 pr-2 font-semibold">박근혜 득표율</th>
            <th className="py-2 pr-2 font-semibold">문재인 득표율</th>
            <th className="py-2 pr-2 font-semibold">득표차</th>
            <th className="py-2 pr-2 font-semibold">박근혜(만 표)</th>
            <th className="py-2 pr-2 font-semibold">문재인(만 표)</th>
            <th className="py-2 pr-2 font-semibold">혼표(박근혜)</th>
            <th className="py-2 pr-2 font-semibold">혼표(문재인)</th>
            <th className="py-2 font-semibold">혼표비율(%)</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['60.00%', '39.58%', '20.42%', '1,836', '1,211', '-259', '259', '18.1%'],
            ['55.00%', '44.58%', '10.42%', '1,683', '1,364', '-106', '106', '7.4%'],
            ['52.00%', '47.58%', '4.42%', '1,591', '1,456', '-14', '14', '1.0%'],
            ['50.00%', '49.58%', '0.42%', '1,530', '1,517', '47', '-47', '3.1%'],
            ['49.79%', '49.79%', '0.00%', '1,523', '1,523', '54', '-54', '3.5%'],
            ['49.58%', '50.00%', '-0.42%', '1,517', '1,530', '60', '-60', '3.9%'],
            ['47.50%', '52.08%', '-4.58%', '1,453', '1,593', '124', '-124', '8.1%'],
            ['44.50%', '55.08%', '-10.58%', '1,361', '1,685', '216', '-216', '14.2%'],
            ['39.50%', '60.08%', '-20.58%', '1,208', '1,838', '369', '-369', '24.2%'],
          ].map((row) => (
            <tr key={row[0]} className="border-b border-white/10">
              {row.map((cell, i) => (
                <td key={i} className="py-2 pr-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs leading-relaxed text-neutral-500">
        1) 공표된 득표 : 박근혜 후보 1,577만 표(51.55%); 문재인 후보 1,469만
        표(48.02%); 기타 후보 13만 표(0.42%)
        <br />
        2) 혼표비율(%) = 혼표 / (공표된 득표수 - 미분류 득표수) × 100
      </p>

      <h2 className="mt-10 text-xl font-bold">가설3: 기계불량</h2>
      <p className="mt-4 leading-relaxed text-neutral-300">
        선거관리라는 중대한 공무와 관련된 일이므로 지극히 확률이 낮다고
        여겨지지만, 선관위에서 근본적이고 치명적인 결함이 있는 투표지분류기를
        납품받았을 가능성이 있다. 한두 기도 아니고 전국의 모든 개표소에서 특정
        후보의 정상 투표지를 미분류표로 토해내었다는 사실을, 앞서 논의한
        가설들을 배제한 채 이해하려면, 애초에 기계에 문제가 있었다고 봐야한다.
        이게 사실이라면 이 기계를 납품받는 과정에서 어떤 ‘비정상적’ 상황이
        벌어졌는지 감찰과 수사가 필요하다. 왜냐하면 오류가 너무도 명백하므로
        누구라도 확인할 수 있을 정도이기 때문이다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        좀 더 부연하자면, 박근혜 후보는 기호 1번이므로 항상 투표지의 가장 위에
        기표된다. 따라서 박근혜 후보의 투표지가 그 밑단에 있었던(기호 2번)
        문재인 후보의 투표지보다 항상 1.5배 정도 미분류 된다는 것은 광학적으로
        스캔한 투표지의 윗부분을 기계가 제대로 판독하지 못한다는 의미이다. 사실
        박근혜 후보의 투표지는 기표란이 투표지의 가장 윗부분에 있기 때문에
        스캔이 가장 용이한 위치에 있다. 따라서 박근혜 후보의 투표지가 문재인
        후보의 투표지보다 1.5배 미분류 되었다는 것은, 기계의 하드웨어 결함으로는
        설명하기 어려운 ‘비정상적’인 현상이다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        사실 박근혜 후보의 정상 투표지가 미분류된 사례가 너무 많아서 그렇지,
        문재인 후보의 정상 투표지가 미분류된 36만 건도 결코 적은 수치가 아니다.
        기타 후보들이 워낙 득표율이 낮아서 드러나지 않았을 뿐, 실제로 기계의
        성능에 현격한 문제가 있어서 상단으로 갈수록 기표의 인식률이 저하되었을
        가능성이 있다. 그런데 이런 문제는 몇 번의 시험작동으로도 충분히 발각될
        수 있는 것이다. 즉, 납품과정에서 충분히 걸러낼 수 있었던 오류이므로
        선관위의 책임을 피하기 어렵다.
      </p>

      <h2 className="mt-10 text-xl font-bold">
        남은 것은 충분한 조사와 개표 시스템의 보완
      </h2>
      <p className="mt-4 leading-relaxed text-neutral-300">
        지금까지 논의한 크게는 세 가지, 작게는 다섯 가지 가설들은 여러 가능성
        중에 일부를 상상하여 본 것에 지나지 않는다. 실제로 확인해보기 전에는
        어떤 것도 단정할 수 없다. 하지만, 투표기록이 비정상적이라는 것은 충분히
        검증되었으며, 이는 투표지분류기의 작동에 누군가의 의도가 반영되었음을
        뜻하는 통계적 확증이다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        따라서 우리가 주권자로서 취해야 할 행동은 다음과 같다. 첫째, 선관위가
        이러한 비정상적 기록에 대한 충분한 해명을 하도록 요구하여야 한다.
        필요하다면 촛불이라도 다시 들어야 한다고 여겨진다. 최순실과 박근혜의
        국정농단에 비하기 어려운 중대한 사안이다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        둘째, 시일이 촉박하여 가능한지는 모르겠지만, 다가오는 5월 9일 대선부터
        개표시스템을 보완하도록 요구하여야 한다. 현재처럼 전적으로
        투표지분류기에 의존할 것이 아니라, 분류기에 넣기 전에 테이블을 하나 더
        마련하여 수개표로 먼저 집계한 후, 분류기로 확인하여 심사하는 절차로
        순서를 바꾸자는 제작진의 의견이 합리적이다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        셋째, 선관위가 납득할만한 설명을 하지도 않고, 현재의 개표시스템을
        그대로 유지할 경우에는 우리 스스로 모든 개표 상황을 철저하게 감시해야
        할 것이다. 가능하다면 투표지분류기의 분류과정을 동영상으로 근접
        촬영하여 혼표가 존재하는지 등을 면밀히 살펴야 한다.
      </p>
      <p className="mt-4 leading-relaxed text-neutral-300">
        넷째, 실제로 투표지분류기를 조작한 범인이 누구인지는 모르겠으나, 이미
        통계적으로 비정상적인 것이 확인된 조작방법을 똑같이 사용하지는 않을
        것이다. 물론 단순히 재미로, 과시용으로 해킹한 것이라면 똑같은 짓을
        반복할 지도 모른다. 어쨌든 범인이 밝혀지지 않은 상황이므로 이후의 모든
        선거에 대해서 그 결과의 정보를 공개하도록 청구하고, 이상한 기록을
        하나하나 검증하는 과정을 지속해야 할 것으로 여겨진다.
      </p>

      <h2 className="mt-10 text-xl font-bold">관련 글</h2>
      <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="font-semibold text-neutral-100">
          이슈진단(162) 2012년 대통령선거에서 광학식투표분류에 따른 후보자간
          상대적 불균등성 규명
        </p>
        <p className="mt-2 text-sm leading-relaxed text-neutral-300">
          강세진 연구위원이 전희경 외의 MPSA 2017 논문 발췌문을 번역하고
          주석을 단 글입니다. K값의 정의와 이론적 분포, 구리시 사례와 전국
          모형(K=1.5), 시뮬레이션을 다루며, 선관위의 연령 설명을 직접 검증한
          역주6(노인인구 비율과 무관하게 K≈1.5)을 포함합니다.
        </p>
        <p className="mt-2 text-sm">
          <a
            href="/kr/competition/kang-sejin-162"
            className="font-medium text-blue-300 hover:underline"
          >
            이 사이트에 재게시한 전문 →
          </a>
          {' | '}
          <a
            href="https://saesayon.org/2017/04/29/20846/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-blue-300 hover:underline"
          >
            새사연 원문 →
          </a>
          {' | '}
          <a
            href="https://saesayon.org/wp-content/uploads/2017/04/issue162.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-blue-300 hover:underline"
          >
            전문 PDF →
          </a>
        </p>
        <p className="mt-2 text-xs leading-relaxed text-neutral-500">
          이 글에 실린 논문 저자 표기는 OuJoon Kim으로 되어 있습니다. OuJoon Kim은
          4저자 김어준의 영문 이름입니다.
        </p>
      </div>

      <p className="mt-10 border-t border-white/10 pt-4 text-xs leading-relaxed text-neutral-500">
        〈표와 그림의 출처〉 영화 ‘더 플랜’
        <br />
        저자 강세진 연구위원 | 최초 발행: 새로운 사회를 여는 연구원, 이슈진단 160호,
        2017년 4월 18일 |{' '}
        <a
          href={ORIGINAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-blue-300 hover:underline"
        >
          새사연 원문
        </a>{' '}
        |{' '}
        <a
          href={ORIGINAL_PDF}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-blue-300 hover:underline"
        >
          전문 PDF
        </a>
      </p>
      <p className="mt-6 text-sm">
        <a
          href="/kr/competition"
          className="font-medium text-blue-300 hover:underline"
        >
          ← 대회 페이지로 돌아가기
        </a>
      </p>
    </div>
  );
}
