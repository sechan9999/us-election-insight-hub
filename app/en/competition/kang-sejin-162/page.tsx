// English canonical URL for the Kang Se-jin issue 162 republication.
// Content lives in app/kr/competition/kang-sejin-162/page.tsx (Korean
// article, a translation with annotations of excerpts of the MPSA 2017
// paper); this route renders the same page so /en/competition/kang-sejin-162
// no longer 404s.
import KangSejin162ArticlePage, {
  generateMetadata as krGenerateMetadata,
} from '../../../kr/competition/kang-sejin-162/page';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return krGenerateMetadata();
}

export default function EnglishKangSejin162ArticlePage() {
  return <KangSejin162ArticlePage />;
}
