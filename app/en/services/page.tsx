// English canonical URL for the services page.
// Content lives in app/kr/services/page.tsx (bilingual via ?lang=);
// this route renders the same page forced to English, so
// /en/services is indexable and search engines can find it.
import ServicesPage, {
  generateMetadata as krGenerateMetadata,
} from '../../kr/services/page';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return krGenerateMetadata({ searchParams: Promise.resolve({ lang: 'en' }) });
}

export default function EnglishServicesPage() {
  return <ServicesPage searchParams={Promise.resolve({ lang: 'en' })} />;
}
