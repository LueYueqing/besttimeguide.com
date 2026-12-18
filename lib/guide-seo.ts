export const SITE_URL = 'https://besttimeguide.com'

const SMALL_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'with', 'from'])

export function formatGuideTitle(title: string, modifiedAt?: string | null): string {
  const year = modifiedAt ? new Date(modifiedAt).getUTCFullYear() : NaN
  let next = title.replace(/\s+/g, ' ').trim()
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

  return next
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
    const question = match[1].replace(/\?*$/, '?').trim()
    const answer = match[2].replace(/\s+/g, ' ').trim()
    if (!question || !answer || /\[content to be added\]/i.test(answer) || answer.length < 40) continue
    items.push({ question, answer })
  }
  return items
}

export const CANONICAL_REDIRECTS: Array<{ source: string; destination: string }> = [
  { source: '/best-time-to-visit-lyon-france', destination: '/best-time-to-visit-lyon' },
  { source: '/best-time-to-visit-moscow-russia', destination: '/best-time-to-visit-moscow' },
  { source: '/best-time-to-see-northern-lights-in-iceland', destination: '/best-time-to-see-the-northern-lights-in-iceland' },
  { source: '/best-place-and-time-to-see-northern-lights-in-iceland', destination: '/best-time-to-see-the-northern-lights-in-iceland' },
  { source: '/iceland-best-time-to-visit-for-northern-lights', destination: '/best-time-to-see-the-northern-lights-in-iceland' },
  { source: '/best-time-to-visit-iceland-to-see-northern-lights', destination: '/best-time-to-see-the-northern-lights-in-iceland' },
  { source: '/best-time-topost-on-instagram-wednesday', destination: '/best-time-to-post-on-instagram' },
  { source: '/best-days-and-times-to-post-on-instagram', destination: '/best-time-to-post-on-instagram' },
  { source: '/best-times-to-post-on-instagram', destination: '/best-time-to-post-on-instagram' },
  { source: '/when-is-the-best-time-to-post-on-instagram', destination: '/best-time-to-post-on-instagram' },
  { source: '/whens-the-best-time-to-post-on-instagram', destination: '/best-time-to-post-on-instagram' },
  { source: '/best-time-to-post-on-instagram-for-likes', destination: '/best-time-to-post-on-instagram' },
  { source: '/best-time-to-post-on-instagram-today', destination: '/best-time-to-post-on-instagram' },
  { source: '/best-time-to-post-on-instagram-on-a-friday', destination: '/best-time-to-post-on-instagram-on-friday' },
  { source: '/best-time-to-post-on-instagram-on-a-monday', destination: '/best-time-to-post-on-instagram-on-monday' },
  { source: '/best-time-to-post-on-instagram-on-a-tuesday', destination: '/best-time-to-post-on-instagram-on-tuesday' },
  { source: '/best-time-to-post-on-instagram-on-a-wednesday', destination: '/best-time-to-post-on-instagram-on-wednesday' },
  { source: '/best-time-to-post-in-instagram-on-wednesday', destination: '/best-time-to-post-on-instagram-on-wednesday' },
  { source: '/best-time-to-post-instagram-on-wednesday', destination: '/best-time-to-post-on-instagram-on-wednesday' },
  { source: '/best-time-to-post-on-instagram-wednesday', destination: '/best-time-to-post-on-instagram-on-wednesday' },
  { source: '/best-time-to-post-on-wednesday-instagram', destination: '/best-time-to-post-on-instagram-on-wednesday' },
  { source: '/best-time-to-post-on-wednesday-on-instagram', destination: '/best-time-to-post-on-instagram-on-wednesday' },
  { source: '/best-time-to-post-on-instagram-on-a-thursday', destination: '/best-time-to-post-on-instagram-on-thursday' },
  { source: '/best-time-to-post-on-a-thursday-instagram', destination: '/best-time-to-post-on-instagram-on-thursday' },
  { source: '/best-time-to-post-on-instagram-on-a-saturday', destination: '/best-time-to-post-on-instagram-on-saturday' },
  { source: '/best-time-to-post-in-instagram-on-saturday', destination: '/best-time-to-post-on-instagram-on-saturday' },
  { source: '/best-time-to-upload-on-instagram-on-saturday', destination: '/best-time-to-post-on-instagram-on-saturday' },
  { source: '/best-time-to-post-on-instagram-on-a-sunday', destination: '/best-time-to-post-on-instagram-on-sunday' },
  { source: '/best-time-to-post-in-instagram-on-sunday', destination: '/best-time-to-post-on-instagram-on-sunday' },
  { source: '/best-time-to-upload-on-instagram-on-sunday', destination: '/best-time-to-post-on-instagram-on-sunday' },
  { source: '/best-time-to-visit-yellowstone', destination: '/best-time-to-visit-yellowstone-national-park' },
  { source: '/when-is-the-best-time-to-take-creatine', destination: '/best-time-to-take-creatine' },
  { source: '/best-time-to-go-to-japan', destination: '/best-time-to-visit-japan' },
  { source: '/china-best-time-to-visit', destination: '/best-time-to-visit-china' },
  { source: '/what-is-the-best-time-to-visit-china', destination: '/best-time-to-visit-china' },
  { source: '/what-is-the-best-time-to-go-to-china', destination: '/best-time-to-visit-china' },
  { source: '/what-is-the-best-time-of-year-to-visit-china', destination: '/best-time-to-visit-china' },
  { source: '/best-time-to-visit-tibet-china-90', destination: '/best-time-to-visit-tibet' },
]
