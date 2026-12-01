// English canonical URL for the participant guide.
// Content lives in app/kr/competition/guide/page.tsx (bilingual via
// ?lang=); this route renders the same guide forced to English, so
// /en/competition/guide no longer 404s and search engines can index it.
import CompetitionGuidePage, {
  generateMetadata as krGenerateMetadata,
} from '../../../kr/competition/guide/page';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return krGenerateMetadata({ searchParams: Promise.resolve({ lang: 'en' }) });
}

export default function EnglishCompetitionGuidePage() {
  return <CompetitionGuidePage searchParams={Promise.resolve({ lang: 'en' })} />;
}
