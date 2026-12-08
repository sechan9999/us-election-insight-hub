import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'US Election Insights Hub',
  description: '2026 US midterm forecast board (ko/en): chamber control probabilities, battleground polling averages, uncertainty ranges.',
};

// Sitewide structured data so search engines can identify the publisher.
// (No JSON-LD existed anywhere on the site before 2026-12-08.)
const ORG_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Electoral Insights Hub',
  alternateName: '선거 인사이트 허브',
  url: 'https://app.ohmycodellc.com/',
  description:
    'Bilingual election-data platform publishing Korean presidential election records (18th–21st, 2012–2025) and US election results with reproducible analysis.',
  parentOrganization: {
    '@type': 'Organization',
    name: 'OhMyCode LLC',
    url: 'https://ohmycodellc.com/',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_JSON_LD) }}
        />
        {children}
      </body>
    </html>
  );
}
