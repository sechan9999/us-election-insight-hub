// English canonical URL for the Kang Se-jin article republication.
// Content lives in app/kr/competition/kang-sejin/page.tsx (Korean article,
// republished with the author's permission); this route renders the same
// page so /en/competition/kang-sejin no longer 404s.
import KangSejinArticlePage, {
  generateMetadata as krGenerateMetadata,
} from '../../../kr/competition/kang-sejin/page';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return krGenerateMetadata();
}

export default function EnglishKangSejinArticlePage() {
  return <KangSejinArticlePage />;
}
