import { tagSlug } from './topic-tags'

interface Candidate {
  id: number
  slug: string
  category: string
  tags: string[]
}

const GROUPS = ['travel', 'social-media', 'health', 'shopping', 'lifestyle']
const WEEKDAY = /^(mon|tues|wednes|thurs|fri|satur|sun)day$/

// Looser connections used only for choosing related guides.
const AFFINITY: RegExp[] = [
  /hawaii|bali|tahiti|aruba|cancun|puerto-rico|galapagos|south-beach|sanibel|costa-rica/,
  /costa-rica|galapagos|cancun|whale/,
  /alaska|iceland|northern-lights|norway|switzerland|snow|moraine/,
  /australia|new-zealand|tahiti/,
  /maine|newport|nova-scotia|seattle/,
  /skyline-drive|natchez|-nc$|shenandoah/,
  /lake-chelan|lake-tahoe|lake-moraine|smith-rock|seattle/,
  /las-vegas|death-valley|moab|oak-glen|redwood/,
  /mardi-gras|christmas|mall-of-america|disney|las-vegas/,
  /echinacea|lawn|grass/,
  /buy-a-car|plane-tickets|charge-ev/,
  /pregnancy|hormone|estrogen/,
  /blood-pressure|blood-sugar|metformin|weigh-yourself/,
  /vitamin-d/,
]

function groupOf(c: Candidate): string {
  return c.tags.map(tagSlug).find((tag) => GROUPS.includes(tag)) || tagSlug(c.category)
}

/**
 * Pick related guides by shared topic tags, weighting rare tags higher.
 * Remaining slots go to the following guides in the same topic group, so each
 * page links to a different set and every guide receives internal links.
 */
export function pickRelated<T extends Candidate>(current: Candidate, candidates: T[], limit = 6): T[] {
  const pool = candidates
    .filter((c) => c.id !== current.id)
    .sort((a, b) => (a.slug < b.slug ? -1 : 1))
  const ring = [...pool.filter((c) => c.slug > current.slug), ...pool.filter((c) => c.slug <= current.slug)]
  const distance = new Map(ring.map((c, i) => [c.id, i]))

  const frequency = new Map<string, number>()
  for (const c of candidates) for (const tag of c.tags) frequency.set(tag, (frequency.get(tag) || 0) + 1)

  const own = new Set(current.tags.filter((tag) => !GROUPS.includes(tagSlug(tag))))
  const affinities = AFFINITY.filter((re) => re.test(current.slug))
  const weight = (tag: string) => (WEEKDAY.test(tagSlug(tag)) ? 0.04 : 1 / (frequency.get(tag) || 1))

  const scored = ring
    .map((c) => ({
      c,
      score:
        c.tags.reduce((sum, tag) => (own.has(tag) ? sum + weight(tag) : sum), 0) +
        affinities.filter((re) => re.test(c.slug)).length * 0.1,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || distance.get(a.c.id)! - distance.get(b.c.id)!)
    .map((item) => item.c)

  const group = groupOf(current)
  const sameGroup = ring.filter((c) => groupOf(c) === group)
  const picked: T[] = []
  const add = (list: T[], max: number) => {
    for (const c of list) {
      if (picked.length >= max) break
      if (!picked.includes(c)) picked.push(c)
    }
  }
  add(scored, Math.max(limit - 1, 1))
  add(sameGroup, limit)
  add(scored, limit)
  add(ring.filter((c) => groupOf(c) === 'travel'), limit)
  add(ring, limit)
  return picked
}
