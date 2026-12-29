/**
 * Reader-facing tags derived from an article's topic.
 * Stored season/month tags stay in the database for the homepage modules,
 * but they are only shown when the article title itself names that period.
 */

const MAX_VISIBLE_TAGS = 6

const CALENDAR = [
  'spring', 'summer', 'autumn', 'fall', 'winter',
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
]
const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const PLATFORMS = ['instagram', 'facebook', 'tiktok', 'linkedin', 'youtube', 'pinterest', 'twitter', 'snapchat', 'threads']

const GENERIC_TAGS = new Set(['guide', 'guides', 'best-time', 'best-time-to-post', 'timing', 'tips'])
const CATEGORY_TAGS = new Set(['travel', 'social-media', 'health', 'shopping', 'lifestyle'])

const SPECIAL_LABELS: Record<string, string> = {
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  coq10: 'CoQ10',
  usa: 'USA',
  uk: 'UK',
  ev: 'EV',
  b2b: 'B2B',
  ny: 'NY',
  d3: 'D3',
  k2: 'K2',
}
const SMALL_WORDS = new Set(['of', 'and', 'the', 'in', 'on', 'for', 'to'])

export function tagSlug(tag: string): string {
  return tag.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export function tagLabel(tag: string): string {
  return tagSlug(tag)
    .split('-')
    .filter(Boolean)
    .map((word, index) => {
      if (SPECIAL_LABELS[word]) return SPECIAL_LABELS[word]
      if (index > 0 && SMALL_WORDS.has(word)) return word
      return word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}

function has(text: string, phrase: string): boolean {
  return `-${text}-`.includes(`-${phrase}-`)
}

function isCalendarTag(key: string): boolean {
  return CALENDAR.includes(key) || /^(season|month|week|day|year)-/.test(key)
}

type Rule = [RegExp, string[]]

function matchRules(text: string, rules: Rule[]): string[] {
  return rules.filter(([test]) => test.test(`-${text}-`)).flatMap(([, tags]) => tags)
}

// Rules that replace the subject parsed from the slug.
const TRAVEL_SUBJECT_RULES: Rule[] = [
  [/-(northern-lights|aurora|aurora-borealis)-/, ['northern-lights']],
  [/-great-wall-/, ['great-wall-of-china']],
  [/-australia-and-new-zealand-/, ['australia', 'new-zealand']],
  [/-seattle-(and-)?vancouver-/, ['seattle', 'vancouver']],
  [/-new-orleans-mardi-gras-/, ['new-orleans', 'mardi-gras']],
  [/-(walt-)?disney-world-/, ['walt-disney-world']],
  [/-south-beach-/, ['south-beach', 'miami']],
  [/-glacier-national-park-/, ['glacier-national-park']],
  [/-ny-botanical-garden-/, ['new-york-botanical-garden']],
  [/-new-york-city-/, ['new-york']],
  [/-nc-/, ['north-carolina']],
  [/-north-?east-india-/, ['northeast-india']],
  [/-lake-moraine-/, ['moraine-lake']],
]

// Broader groupings added after the subject.
const TRAVEL_GROUP_RULES: Rule[] = [
  [/-iceland-/, ['iceland']],
  [/-fall-colors-/, ['fall-foliage']],
  [/-first-time-/, ['first-time-visitors']],
  [/-(national-park|yellowstone|skyline-drive)-/, ['national-parks']],
  [/-gardens?-/, ['gardens']],
  [/-(china|tibet|great-wall)-/, ['china']],
  [/-(florida|orlando|miami|south-beach|sanibel-island|walt-disney-world|leu-gardens)-/, ['florida']],
  [/-(new-york|sleepy-hollow-ny|ny-botanical-garden)-/, ['new-york']],
  [/-(india|mussoorie|nagaland|spiti-valley)-/, ['india']],
  [/-pashupatinath-/, ['nepal']],
  [/-(lyon|france)-/, ['france']],
  [/-(moscow|russia)-/, ['russia']],
  [/-cancun-/, ['mexico']],
  [/-bali-/, ['indonesia']],
  [/-(nova-scotia|lake-moraine|vancouver)-/, ['canada']],
  [/-lake-district-/, ['uk']],
  [/-(aruba|puerto-rico)-/, ['caribbean']],
  [/-(iceland|ireland|norway|amsterdam|italy|lithuania|lyon|france|moscow|portugal|switzerland|lake-district)-/, ['europe']],
  [/-(japan|china|tibet|bali|thailand|malaysia|india|mussoorie|nagaland|spiti-valley|pashupatinath)-/, ['asia']],
]

const TRAVEL_COUNTRY_SUFFIX = /-(china|netherlands|italy|france|russia|india|malaysia|french-polynesia|va|ny)$/

const HEALTH_RULES: Rule[] = [
  [/-ubiquinol-/, ['ubiquinol']],
  [/-(coq10|ubiquinol)-/, ['coq10']],
  [/-vitamin-d3-/, ['vitamin-d3']],
  [/-k2-/, ['vitamin-k2']],
  [/-magnesium-/, ['magnesium']],
  [/-fish-oil-/, ['fish-oil']],
  [/-blood-pressure-/, ['blood-pressure']],
  [/-blood-sugar-/, ['blood-sugar']],
  [/-diabetes-/, ['diabetes']],
  [/-estrogen-cream-/, ['estrogen-cream']],
  [/-hormone-imbalance-/, ['hormone-imbalance']],
  [/-(coq10|ubiquinol|creatine|ashwagandha|berberine|magnesium|probiotics|supplements?|vitamins?|turmeric|fish-oil)-/, ['supplements']],
  [/-(naltrexone|zoloft|lexapro|metformin|wegovy|topamax|estrogen-cream|medicines?|medications?)-/, ['medication']],
]

const LIFESTYLE_RULES: Rule[] = [
  [/-echinacea-/, ['echinacea', 'gardening']],
  [/-grass-seed-/, ['grass-seed']],
  [/-aerate-/, ['lawn-aeration']],
  [/-(lawn|grass)-/, ['lawn-care']],
  [/-charge-ev-/, ['ev-charging']],
  [/-illinois-/, ['illinois']],
  [/-weigh-yourself-/, ['body-weight']],
  [/-vote-/, ['voting']],
]

const SHOPPING_RULES: Rule[] = [
  [/-(flights?|plane-tickets|airfare)-/, ['flights']],
  [/-buy-a-car-/, ['car-buying']],
]

type Topic = 'social-media' | 'health' | 'travel' | 'shopping' | 'lifestyle' | 'other'

function detectTopic(text: string, category: string): Topic {
  if (PLATFORMS.some((p) => has(text, p))) return 'social-media'
  if (/(^|-)to-(plant|transplant)-/.test(text)) return 'lifestyle'
  if (/(^|-)to-(take|check-blood|apply-estrogen|test-for)-/.test(text)) return 'health'
  const key = tagSlug(category)
  return CATEGORY_TAGS.has(key) ? (key as Topic) : 'other'
}

/** The part of a slug after the action verb, e.g. "visit-lake-tahoe-for-snow" -> "lake-tahoe-for-snow". */
function afterVerb(text: string, verbs: string): string {
  const match = text.match(new RegExp(`(?:^|-)to-?(?:${verbs})-(?:(?:to|in|on|for)-)?(?:(?:the|a|an|your)-)?(.+)$`))
  return match ? match[1] : ''
}

function splitSubject(rest: string): { subject: string; extra: string[] } {
  const parts = rest.split(/-(?:for|in|at|with|during|to-see|to-avoid)-/)
  const subject = parts[0]
  const extra = parts
    .slice(1)
    .map((part) => part.replace(/^(the|a|an)-/, ''))
    .filter((part) => part && part.split('-').length <= 3 && !/^(first-time|fall-colors|aurora-borealis)$/.test(part))
  return { subject, extra }
}

function isUsableSubject(subject: string): boolean {
  const words = subject.split('-').filter(Boolean)
  return words.length > 0 && words.length <= 4
}

function socialTags(text: string): string[] {
  const platforms = PLATFORMS.filter((p) => has(text, p))
  const days = WEEKDAYS.filter((d) => has(text, d) || has(text, `${d}s`))
  return [...platforms, 'social-media', ...days]
}

function travelTags(text: string): string[] {
  const { subject, extra } = splitSubject(afterVerb(text, 'visit|go|travel|see'))
  const suffix = subject.match(TRAVEL_COUNTRY_SUFFIX)?.[1]
  const place = subject.replace(TRAVEL_COUNTRY_SUFFIX, '')
  const replaced = matchRules(text, TRAVEL_SUBJECT_RULES)
  const lead = replaced.length > 0 ? replaced : isUsableSubject(place) ? [place] : []
  const country = suffix && suffix.length > 2 ? [suffix] : []
  return [...lead, ...extra, ...country, ...matchRules(text, TRAVEL_GROUP_RULES), 'travel']
}

function healthTags(text: string): string[] {
  const ruled = matchRules(text, HEALTH_RULES)
  const rest = afterVerb(text, 'take|check|apply|test').replace(/-\d+-?mg.*$|-once-a-day.*$/, '')
  const { subject, extra } = splitSubject(rest)
  const groups = new Set(['supplements', 'medication'])
  const specific = ruled.filter((t) => !groups.has(t))
  const lead = specific.length === 0 && isUsableSubject(subject) && !/^supplements?(-chart)?$/.test(subject) ? [subject] : []
  return [...lead, ...specific, ...extra.filter((t) => t !== 'nausea'), ...ruled.filter((t) => groups.has(t)), 'health']
}

function genericTags(text: string, topic: Topic, category: string): string[] {
  const rules = topic === 'shopping' ? SHOPPING_RULES : topic === 'lifestyle' ? LIFESTYLE_RULES : []
  const ruled = matchRules(text, rules)
  const group = topic === 'other' ? tagSlug(category) : topic
  if (ruled.length > 0) return [...ruled, group]
  const { subject, extra } = splitSubject(afterVerb(text, 'buy|book|get|sell|rent|order|start|do'))
  return [...(isUsableSubject(subject) ? [subject] : []), ...extra, group]
}

function storedTopicTags(stored: string[], text: string): string[] {
  return stored
    .filter((tag) => typeof tag === 'string')
    .map(tagSlug)
    .filter((key) => {
      if (!key || GENERIC_TAGS.has(key) || CATEGORY_TAGS.has(key)) return false
      if (isCalendarTag(key)) return false
      if (/(^|-)20\d{2}(-|$)/.test(key)) return false
      return key.split('-').length <= 2 || has(text, key)
    })
}

export function topicTags(slug: string, title: string, category: string, stored: string[] = []): string[] {
  const text = tagSlug(slug || title).replace(/-(20\d{2}|\d{2,})$/, '')
  const topic = detectTopic(text, category)

  let derived: string[]
  if (topic === 'social-media') derived = socialTags(text)
  else if (topic === 'travel') derived = travelTags(text)
  else if (topic === 'health') derived = healthTags(text)
  else derived = genericTags(text, topic, category)

  const namedPeriods = CALENDAR.filter((period) => has(text, period) && !has(text, `${period}-colors`))
  const base = Array.from(new Set([...derived, ...namedPeriods].filter(Boolean)))
  const extra = storedTopicTags(stored, text).filter((tag) => !base.includes(tag)).slice(0, 2)
  // Keep the category tag last on non-social guides.
  const group = topic !== 'social-media' && base.length > 1 ? base.filter((tag) => tag === topic) : []
  const all = Array.from(new Set([...base.filter((tag) => !group.includes(tag)), ...extra, ...group]))
  return all.slice(0, MAX_VISIBLE_TAGS).map(tagLabel)
}
