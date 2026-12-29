import canonicalRedirects from './canonical-redirects.json'

export const SITE_URL = 'https://besttimeguide.com'

const SMALL_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'with', 'from'])

const BRAND_CASING: Record<string, string> = {
  coq10: 'CoQ10',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  usa: 'USA',
  uk: 'UK',
}

export function formatGuideTitle(title: string, modifiedAt?: string | null): string {
  const year = modifiedAt ? new Date(modifiedAt).getUTCFullYear() : NaN
  // Some imported titles kept a trailing search-volume column, e.g. "echinacea\t90".
  let next = title.replace(/\t\s*\d+\s*$/, '').replace(/\s+/g, ' ').trim()
  next = next.replace(/\s+\/\s+/g, ': ')
  if (Number.isFinite(year)) {
    next = next.replace(/\b20\d{2}\b/g, String(year))
  }

  const letters = next.replace(/[^A-Za-z]/g, '')
  const lowerCount = letters.replace(/[A-Z]/g, '').length
  if (letters.length > 0 && lowerCount / letters.length > 0.8) {
    next = next
      .split(' ')
      .map((word, index, all) => {
        const core = word.replace(/[^A-Za-z0-9&]/g, '').toLowerCase()
        if (index > 0 && index < all.length - 1 && SMALL_WORDS.has(core)) {
          return word.toLowerCase()
        }
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      })
      .join(' ')
  }

  return next.replace(/\b(coq10|linkedin|tiktok|youtube|usa|uk)\b/gi, (word) => BRAND_CASING[word.toLowerCase()])
}

export function authorPath(name: string, id: number): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'author'
  return `/author/${base}-${id}`
}

export function parseAuthorId(slug: string): number | null {
  const match = slug.match(/-(\d+)$/)
  if (!match) return null
  const id = Number(match[1])
  return Number.isInteger(id) && id > 0 ? id : null
}

const CALENDAR_TAG = /^(week|day|month|year)-\d+$/i

export function visibleTags(tags: string[]): string[] {
  return tags.filter((tag) => tag.trim() && !CALENDAR_TAG.test(tag.trim()))
}

export function categoryPath(category: string): string {
  return `/category/${category.toLowerCase().replace(/\s+/g, '-')}`
}

export interface OfficialSource {
  name: string
  url: string
}

const SOURCE_RULES: Array<{ test: RegExp; sources: OfficialSource[] }> = [
  { test: /japan/, sources: [{ name: 'Japan National Tourism Organization', url: 'https://www.japan.travel/en/' }] },
  { test: /italy|rome|venice|florence|milan|tuscany|amalfi|sicily|garda/, sources: [{ name: 'Italia.it', url: 'https://www.italia.it/en' }] },
  { test: /iceland|northern-lights/, sources: [{ name: 'Visit Iceland', url: 'https://www.visiticeland.com/' }, { name: 'Icelandic Road and Coastal Administration', url: 'https://www.road.is/' }] },
  { test: /thailand/, sources: [{ name: 'Tourism Authority of Thailand', url: 'https://www.tourismthailand.org/' }] },
  { test: /hawaii/, sources: [{ name: 'Hawaii Tourism Authority', url: 'https://www.gohawaii.com/' }] },
  { test: /creatine/, sources: [{ name: 'NIH Office of Dietary Supplements: exercise and athletic performance', url: 'https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/' }] },
  { test: /vitamin-d|vitamin-b|coq10|ubiquinol|supplement|turmeric|berberine/, sources: [{ name: 'NIH Office of Dietary Supplements', url: 'https://ods.od.nih.gov/' }] },
]

export function officialSources(slug: string, category: string): OfficialSource[] {
  const normalized = `${category} ${slug}`.toLowerCase()
  if (!/travel|health/.test(category.toLowerCase()) && !/travel|health/.test(normalized)) {
    const matched = SOURCE_RULES.filter((rule) => rule.test.test(slug))
    return matched.flatMap((rule) => rule.sources)
  }
  return SOURCE_RULES.filter((rule) => rule.test.test(slug)).flatMap((rule) => rule.sources)
}

export interface FaqItem {
  question: string
  answer: string
}

export function extractFaq(content: string): FaqItem[] {
  const items: FaqItem[] = []
  const pattern = /###\s*(?:Q:\s*)?(.+?)\s*\n+A:\s*([\s\S]*?)(?=\n###\s|\n##\s|$)/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(content)) !== null) {
    const question = match[1].replace(/\*\*/g, '').trim().replace(/\?*$/, '?')
    const answer = match[2]
      .split(/\n\s*(?:-{3,}|\*\*\*|!\[)/)[0]
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!question || !answer || /\[content to be added\]/i.test(answer) || answer.length < 40) continue
    items.push({ question, answer })
  }
  return items
}

export const CANONICAL_REDIRECTS: Array<{ source: string; destination: string }> = canonicalRedirects

export const REDIRECTED_SLUGS = CANONICAL_REDIRECTS.map((redirect) => redirect.source.slice(1))

const redirectTargets = new Map(CANONICAL_REDIRECTS.map((redirect) => [redirect.source.slice(1), redirect.destination.slice(1)]))

export function isRedirectedSlug(slug: string): boolean {
  return redirectTargets.has(slug)
}

export function canonicalSlug(slug: string): string {
  return redirectTargets.get(slug) || slug
}
