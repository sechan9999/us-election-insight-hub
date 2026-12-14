import type { MetadataRoute } from 'next';

// Sitemap for search engines (added 2026-12-01; previously the site had
// none — /sitemap.xml 404'd). Lists canonical URLs only; the archive
// originals are deliberately excluded (see robots.txt allowlist).
const PAGES = [
  { path: '/kr/competition', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/en/competition', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/kr/competition/guide', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/en/competition/guide', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/kr/competition/tutorial', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/en/competition/tutorial', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/kr/services', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/en/services', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/kr/competition/kang-sejin', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/en/competition/kang-sejin', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/kr/competition/kang-sejin-162', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/en/competition/kang-sejin-162', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/kr', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/kr/about', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/kr/agent', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/us', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/us/results', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/maps', changeFrequency: 'monthly', priority: 0.7 },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://app.ohmycodellc.com';
  return PAGES.map((p) => ({
    url: `${base}${p.path}`,
    lastModified: new Date(),
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
