// English canonical URL for the competition page.
// Content lives in app/kr/competition/page.tsx (bilingual via ?lang=);
// this route renders the same page forced to English, so
// /en/competition no longer 404s and search engines can index it.
import CompetitionPage, {
  generateMetadata as krGenerateMetadata,
} from '../../kr/competition/page';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return krGenerateMetadata({ searchParams: Promise.resolve({ lang: 'en' }) });
}

export default function EnglishCompetitionPage() {
  return <CompetitionPage searchParams={Promise.resolve({ lang: 'en' })} />;
}
