import { SITE_URL } from './guide-seo'

/**
 * Stock covers that turned out to be unrelated to their guide (wheat, roses,
 * train interiors...). Keyed by the original file so a cover replaced later
 * in the dashboard is shown as-is.
 */
const COVER_REPLACEMENTS: Record<string, string> = {
  '2026-08-04/best-time-to-post-on-linkedin-on-saturday-cover.webp': 'social-linkedin',
  '2025-12-30/best-time-to-post-on-instagram-on-saturday-cover.webp': 'social-instagram-1',
  '2025-12-30/best-time-to-upload-on-instagram-on-saturday-cover.webp': 'social-instagram-1',
  '2025-12-30/best-time-to-post-on-instagram-on-a-saturday-cover.jpg': 'social-instagram-1',
  '2025-12-27/best-time-to-post-on-instagram-on-sunday-cover.jpg': 'social-instagram-2',
  '2025-12-30/best-time-to-post-in-instagram-on-sunday-cover.jpg': 'social-instagram-2',
  '2025-12-30/best-time-to-upload-on-instagram-on-sunday-cover.jpg': 'social-instagram-2',
  '2025-12-29/upload-1767016122738-image.webp': 'social-instagram-3',
  '2025-12-27/best-time-topost-on-instagram-wednesday-cover.jpg': 'social-phone',
  '2026-02-02/best-time-to-take-supplements-chart-cover.webp': 'health-supplements',
  '2026-02-02/best-time-to-take-coq10-and-fish-oil-cover.webp': 'health-softgels-1',
  '2026-02-01/when-is-the-best-time-to-take-coq10-supplement-cover.webp': 'health-softgels-2',
  '2026-01-31/best-time-to-take-ubiquinol-coq10-cover.webp': 'health-softgels-1',
  '2025-12-27/best-time-of-day-to-take-zoloft-for-anxiety-cover.jpg': 'health-medication',
  '2026-01-12/best-time-to-visit-tibet-china-90-cover.webp': 'travel-tibet',
}

export function resolveCoverImage(coverImage: string | null | undefined): string | null {
  if (!coverImage) return null
  const key = coverImage.split('/article/')[1]
  const replacement = key ? COVER_REPLACEMENTS[key] : undefined
  return replacement ? `${SITE_URL}/covers/${replacement}.webp` : coverImage
}

/** Off-topic stock photos inside article bodies, keyed the same way as covers. */
const INLINE_REPLACEMENTS: Record<string, { file: string; alt: string }> = {
  '2025-12-27/best-time-to-post-on-instagram-on-tuesday-3-person-using-a-phone-to-post-a.jpg': {
    file: 'social-instagram-feed',
    alt: 'Hand holding a smartphone that shows an Instagram photo grid',
  },
}

export function replaceInlineImages(content: string): string {
  return content.replace(/!\[[^\]]*\]\(https?:\/\/[^)\s]+\/article\/([^)\s]+)\)/g, (match, key: string) => {
    const replacement = INLINE_REPLACEMENTS[key]
    return replacement ? `![${replacement.alt}](${SITE_URL}/covers/${replacement.file}.webp)` : match
  })
}

interface ImageGuard {
  /** A stock photo is accepted only if its tags mention one of these. */
  relevant: RegExp
  rejected: RegExp
  fallbackQueries: string[]
}

const IMAGE_GUARDS: Record<string, ImageGuard> = {
  'social-media': {
    relevant: /social|smartphone|phone|mobile|app\b|laptop|computer|analytics|screen|instagram|facebook|linkedin|tiktok|online|internet/i,
    rejected: /\b(ring|jewel\w*|wedding|engagement|flowers?|roses?|wheat|field|sunset|nature|landscape)\b/i,
    fallbackQueries: ['social media smartphone', 'smartphone app', 'laptop analytics', 'person using smartphone'],
  },
  health: {
    relevant: /\b(pills?|capsules?|softgels?|supplements?|vitamins?|medicine|medication|pharma\w*|drugs?|doctor|physician|blood|pregnancy|creatine)\b/i,
    rejected: /covid|coronavirus|train|subway|forest|wheat|coffee|soup|robot|cannabis|marijuana/i,
    fallbackQueries: ['vitamins capsules', 'supplement pills', 'medication tablets', 'doctor patient'],
  },
}

function guardFor(category: string, title: string): ImageGuard | undefined {
  if (/instagram|facebook|linkedin|tiktok|youtube|pinterest/i.test(title)) return IMAGE_GUARDS['social-media']
  if (/time (of day )?to take /i.test(title)) return IMAGE_GUARDS.health
  return IMAGE_GUARDS[category.toLowerCase().trim().replace(/\s+/g, '-')]
}

export function hasImageGuard(category: string, title: string): boolean {
  return Boolean(process.env.PIXABAY_API_KEY && guardFor(category, title))
}

interface PixabayHit {
  tags?: string
  webformatURL?: string
}

async function pixabayHits(query: string, apiKey: string): Promise<PixabayHit[]> {
  try {
    const url = `https://pixabay.com/api/?key=${apiKey}&q=${encodeURIComponent(query.slice(0, 100))}&image_type=photo&orientation=horizontal&per_page=20&safesearch=true`
    const response = await fetch(url)
    if (!response.ok) return []
    const data = await response.json()
    return Array.isArray(data.hits) ? data.hits : []
  } catch (error) {
    console.error('[Pixabay 搜索异常]:', error)
    return []
  }
}

/**
 * Pixabay matches any single word of a query ("engagement" returns rings),
 * so for abstract topics keep only photos whose tags fit the category.
 */
export async function searchCategoryImage(
  keywords: string,
  title: string,
  category: string,
  index = 0
): Promise<string | null> {
  const guard = guardFor(category, title)
  const apiKey = process.env.PIXABAY_API_KEY
  if (!guard || !apiKey) return null

  const accept = (hits: PixabayHit[]) =>
    hits.filter((hit) => hit.webformatURL && guard.relevant.test(hit.tags || '') && !guard.rejected.test(hit.tags || ''))

  const platform = title.match(/instagram|facebook|linkedin|tiktok|youtube|pinterest/i)?.[0].toLowerCase()
  const fallback = guard.fallbackQueries[index % guard.fallbackQueries.length]
  const queries = [index === 0 && platform ? platform : '', keywords, fallback, ...guard.fallbackQueries].filter(Boolean)

  for (const query of Array.from(new Set(queries))) {
    const hits = accept(await pixabayHits(query, apiKey))
    if (hits.length > 0) return hits[index % Math.min(hits.length, 5)].webformatURL || null
  }
  return null
}
