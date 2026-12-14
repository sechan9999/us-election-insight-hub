// English canonical URL for the starter tutorial.
// Content lives in app/kr/competition/tutorial/page.tsx (bilingual via
// ?lang=); this route renders the same tutorial forced to English, so
// /en/competition/tutorial is indexable like /en/competition/guide.
import CompetitionTutorialPage, {
  generateMetadata as krGenerateMetadata,
} from '../../../kr/competition/tutorial/page';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return krGenerateMetadata({ searchParams: Promise.resolve({ lang: 'en' }) });
}

export default function EnglishCompetitionTutorialPage() {
  return <CompetitionTutorialPage searchParams={Promise.resolve({ lang: 'en' })} />;
}
