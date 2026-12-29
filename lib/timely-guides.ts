/**
 * Hand-picked guides for the homepage "right now" columns.
 * Stored calendar tags are sparse and overlap, so these lists come first.
 */

const v = (...places: string[]) => places.map((p) => `best-time-to-visit-${p}`)

const SEASON_PICKS: Record<string, string[]> = {
  winter: [...v('thailand', 'lake-tahoe-for-snow'), 'best-time-to-see-northern-lights-in-norway', ...v('big-bend-national-park', 'aruba', 'switzerland')],
  spring: [...v('japan', 'italy', 'portugal', 'amsterdam-netherlands', 'moab-national-park'), 'when-is-the-best-time-to-plant-grass-seed'],
  summer: ['best-time-to-go-to-alaska', ...v('iceland', 'lake-tahoe-in-summer', 'bali', 'lake-moraine', 'yellowstone-national-park')],
  autumn: [...v('new-york-in-fall', 'shenandoah-national-park-for-fall-colors', 'china', 'lake-garda-italy', 'sleepy-hollow-ny', 'oak-glen')],
}

const MONTH_PICKS: Record<string, string[]> = {
  january: [...v('death-valley-national-park', 'cancun'), 'best-time-of-year-to-travel-to-costa-rica', ...v('australia-and-new-zealand', 'penang-malaysia')],
  february: [...v('mardi-gras', 'alaska-to-see-northern-lights', 'new-zealand', 'puerto-rico', 'south-beach')],
  march: [...v('sanibel-island-for-shells', 'leu-gardens', 'las-vegas-2026'), 'best-time-to-travel-to-hong-kong-china', ...v('big-bend-national-park')],
  april: [...v('shanghai-china', 'smith-rock-state-park', 'meijer-gardens', 'natchez-trace-parkway', 'ny-botanical-garden')],
  may: [...v('great-wall-of-china', 'tahiti-french-polynesia', 'mussoorie', 'lyon', 'zhangjiajie-china')],
  june: [...v('lithuania', 'spiti-valley', 'redwood-national-park', 'lake-district'), 'best-time-of-year-to-visit-glacier-national-park'],
  july: [...v('lake-chelan', 'nova-scotia-for-whale-watching', 'maine-for-seafood', 'tibet', 'newport')],
  august: [...v('seattle-and-vancouver', 'the-galapagos-islands'), 'best-time-to-go-to-ireland', ...v('switzerland', 'moscow')],
  september: [...v('beijing-china', 'macau-china', 'skyline-drive', 'lake-district', 'lyon')],
  october: [...v('nova-scotia-for-fall-colors', 'nc', 'pashupatinath', 'north-east-india', 'walt-disney-world-in-florida')],
  november: [...v('nagaland', 'shimla-india', 'thailand', 'death-valley-national-park', 'walt-disney-world-in-florida')],
  december: [...v('new-york-city-at-christmas'), 'best-time-of-year-to-travel-to-costa-rica', ...v('nagaland', 'new-zealand', 'puerto-rico')],
}

const WEEK_PICKS = [
  'best-time-to-buy-plane-tickets',
  'best-time-to-post-on-instagram',
  'best-time-to-buy-a-car',
  'best-time-to-take-coq10',
  'best-time-to-post-on-facebook',
  'best-time-to-take-vitamin-d',
  'best-time-to-charge-ev-car-at-home-illinois',
  'best-time-to-take-creatine',
  'best-time-to-post-on-tiktok-today',
  'best-time-to-take-magnesium',
  'when-is-it-the-best-time-to-weigh-yourself',
  'best-time-to-take-supplements-chart',
]

export function timelySlugs(): string[] {
  return Array.from(new Set([...Object.values(SEASON_PICKS).flat(), ...Object.values(MONTH_PICKS).flat(), ...WEEK_PICKS]))
}

interface TimelyCandidate {
  slug: string
  tags: string[]
}

/** Fill the three columns without repeating a guide. Candidates should be sorted by popularity. */
export function pickTimely<T extends TimelyCandidate>(
  candidates: T[],
  time: { season: string; month: string; weekNumber: number },
  limit = 4
): { season: T[]; month: T[]; week: T[] } {
  const bySlug = new Map(candidates.map((c) => [c.slug, c]))
  const used = new Set<string>()
  const take = (slugs: string[], tag?: string) => {
    const picked: T[] = []
    const ordered = [...slugs.map((s) => bySlug.get(s)), ...(tag ? candidates.filter((c) => c.tags.includes(tag)) : [])]
    for (const c of ordered) {
      if (picked.length >= limit) break
      if (!c || used.has(c.slug)) continue
      used.add(c.slug)
      picked.push(c)
    }
    return picked
  }

  const offset = (time.weekNumber * limit) % WEEK_PICKS.length
  const weekly = [...WEEK_PICKS.slice(offset), ...WEEK_PICKS.slice(0, offset)]
  const month = take(MONTH_PICKS[time.month] || [], `month-${time.month}`)
  const season = take(SEASON_PICKS[time.season] || [], `season-${time.season}`)
  return { season, month, week: take(weekly) }
}
