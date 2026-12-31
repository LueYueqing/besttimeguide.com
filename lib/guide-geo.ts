import { officialSources, type OfficialSource } from './guide-seo'

export interface GuideMethodology {
  sources: OfficialSource[]
  dataBasis: string
  evidenceNotes: string[]
  recommendationScope: string
  excludedFactors: string[]
  selectionSteps: string[]
  disclaimer?: string
}

const TRAVEL_SOURCE_RULES: Array<{ test: RegExp; sources: OfficialSource[] }> = [
  { test: /japan|tokyo|kyoto|osaka/, sources: [{ name: 'Japan National Tourism Organization', url: 'https://www.japan.travel/en/' }] },
  { test: /italy|rome|venice|florence|milan|tuscany|amalfi|sicily|garda/, sources: [{ name: 'Italia.it', url: 'https://www.italia.it/en' }] },
  { test: /iceland|northern-lights/, sources: [{ name: 'Visit Iceland', url: 'https://www.visiticeland.com/' }, { name: 'Icelandic Road and Coastal Administration', url: 'https://www.road.is/' }] },
  { test: /thailand|bangkok|chiang-mai|phuket/, sources: [{ name: 'Tourism Authority of Thailand', url: 'https://www.tourismthailand.org/' }] },
  { test: /hawaii|maui|oahu|kauai/, sources: [{ name: 'Hawaii Tourism Authority', url: 'https://www.gohawaii.com/' }] },
  { test: /china|beijing|shanghai|chengdu/, sources: [{ name: 'China Tourism Academy / Visit China', url: 'https://www.travelchina.gov.cn/' }] },
  { test: /spain|barcelona|madrid|seville/, sources: [{ name: 'Spain Tourism Board', url: 'https://www.spain.info/en/' }] },
  { test: /france|paris|provence|nice/, sources: [{ name: 'Atout France', url: 'https://www.france.fr/en/' }] },
  { test: /greece|athens|santorini|crete/, sources: [{ name: 'Visit Greece', url: 'https://www.visitgreece.gr/' }] },
  { test: /portugal|lisbon|porto|algarve/, sources: [{ name: 'Visit Portugal', url: 'https://www.visitportugal.com/en' }] },
  { test: /germany|berlin|munich|bavaria/, sources: [{ name: 'Germany Tourism', url: 'https://www.germany.travel/en/home.html' }] },
  { test: /netherlands|amsterdam/, sources: [{ name: 'Holland.com', url: 'https://www.holland.com/global/tourism' }] },
  { test: /united-kingdom|uk|london|edinburgh|scotland/, sources: [{ name: 'VisitBritain', url: 'https://www.visitbritain.com/gb/en' }] },
  { test: /ireland|dublin/, sources: [{ name: 'Discover Ireland', url: 'https://www.discoverireland.ie/' }] },
  { test: /switzerland|zurich|zermatt|interlaken/, sources: [{ name: 'Switzerland Tourism', url: 'https://www.myswitzerland.com/en/' }] },
  { test: /norway|oslo|lofoten|fjord/, sources: [{ name: 'Visit Norway', url: 'https://www.visitnorway.com/' }] },
  { test: /sweden|stockholm/, sources: [{ name: 'Visit Sweden', url: 'https://visitsweden.com/' }] },
  { test: /australia|sydney|melbourne/, sources: [{ name: 'Tourism Australia', url: 'https://www.australia.com/en' }] },
  { test: /new-zealand|auckland|queenstown/, sources: [{ name: 'Tourism New Zealand', url: 'https://www.newzealand.com/int/' }] },
  { test: /canada|vancouver|toronto|banff/, sources: [{ name: 'Destination Canada', url: 'https://www.destinationcanada.com/en' }] },
  { test: /mexico|cancun|tulum|mexico-city/, sources: [{ name: 'Visit Mexico', url: 'https://www.visitmexico.com/en' }] },
  { test: /south-korea|seoul|busan/, sources: [{ name: 'Korea Tourism Organization', url: 'https://english.visitkorea.or.kr/' }] },
  { test: /singapore/, sources: [{ name: 'Singapore Tourism Board', url: 'https://www.visitsingapore.com/' }] },
  { test: /indonesia|bali|jakarta/, sources: [{ name: 'Indonesia Tourism', url: 'https://www.indonesia.travel/gb/en/home' }] },
  { test: /vietnam|hanoi|ho-chi-minh/, sources: [{ name: 'Vietnam Tourism', url: 'https://vietnam.travel/' }] },
  { test: /india|delhi|jaipur|goa/, sources: [{ name: 'Incredible India', url: 'https://www.incredibleindia.gov.in/' }] },
  { test: /turkey|istanbul|cappadocia/, sources: [{ name: 'GoTürkiye', url: 'https://goturkiye.com/' }] },
  { test: /peru|lima|cusco|machu-picchu/, sources: [{ name: 'Peru Travel', url: 'https://www.peru.travel/en' }] },
  { test: /costa-rica/, sources: [{ name: 'Visit Costa Rica', url: 'https://www.visitcostarica.com/en' }] },
  { test: /united-states|usa|america|new-york|las-vegas|california|orlando/, sources: [{ name: 'Visit The USA', url: 'https://www.visittheusa.com/' }] },
  { test: /dubai|united-arab-emirates|uae/, sources: [{ name: 'Visit Dubai', url: 'https://www.visitdubai.com/en' }] },
]

const SOCIAL_MEDIA_SOURCES: OfficialSource[] = [
  { name: 'Sprout Social Insights (posting-time benchmarks)', url: 'https://sproutsocial.com/insights/' },
  { name: 'Hootsuite Blog (social media research)', url: 'https://blog.hootsuite.com/' },
  { name: 'Instagram Business', url: 'https://business.instagram.com/' },
  { name: 'TikTok Business', url: 'https://ads.tiktok.com/business/en' },
]

const HEALTH_SOURCES: OfficialSource[] = [
  { name: 'NIH Office of Dietary Supplements', url: 'https://ods.od.nih.gov/' },
  { name: 'International Society of Sports Nutrition (ISSN)', url: 'https://www.issn.org/' },
  { name: 'PubMed (peer-reviewed literature index)', url: 'https://pubmed.ncbi.nlm.nih.gov/' },
  { name: 'MedlinePlus', url: 'https://medlineplus.gov/' },
]

const SHOPPING_SOURCES: OfficialSource[] = [
  { name: 'U.S. Bureau of Labor Statistics (CPI)', url: 'https://www.bls.gov/cpi/' },
  { name: 'Federal Trade Commission Consumer Advice', url: 'https://consumer.ftc.gov/' },
]

function uniqueSources(sources: OfficialSource[]): OfficialSource[] {
  const seen = new Set<string>()
  return sources.filter((source) => {
    if (seen.has(source.url)) return false
    seen.add(source.url)
    return true
  })
}

function travelSources(slug: string): OfficialSource[] {
  return TRAVEL_SOURCE_RULES.filter((rule) => rule.test.test(slug)).flatMap((rule) => rule.sources)
}

function categorySources(slug: string, category: string): OfficialSource[] {
  const lowerCategory = category.toLowerCase()
  if (lowerCategory === 'travel') return travelSources(slug)
  if (lowerCategory === 'social-media') return SOCIAL_MEDIA_SOURCES
  if (lowerCategory === 'health') return HEALTH_SOURCES
  if (lowerCategory === 'shopping') return SHOPPING_SOURCES
  return []
}

/**
 * Builds the sources and methodology information shown on every guide.
 * The copy separates verifiable evidence from editorial judgment and avoids
 * inventing sample sizes or statistics that no source actually published.
 */
export function guideMethodology(slug: string, category: string): GuideMethodology {
  const lowerCategory = category.toLowerCase()
  const sources = uniqueSources([...categorySources(slug, category), ...officialSources(slug, category)])

  if (lowerCategory === 'social-media') {
    return {
      sources,
      dataBasis:
        'We combine published platform benchmarks and third-party timing studies with the platform-specific advice on this page. Benchmarks are directional starting points, not measurements of your own audience.',
      evidenceNotes: [
        'Published social-media timing studies differ in sample size, platform mix, and observation window; always check the study details before treating a window as universal.',
        'Numbers stated as platform or study findings are sourced; time-zone conversions and scheduling advice are editorial guidance based on those findings.',
      ],
      recommendationScope:
        'Assume a general audience in the platform’s primary markets. Your own followers, industry, and content format can shift peak engagement hours.',
      excludedFactors: [
        'Your account’s historical engagement by hour',
        'Follower time zones and device mix',
        'Platform algorithm or format changes after publication',
      ],
      selectionSteps: [
        'Convert the suggested window into your audience’s local time zone.',
        'Check your own analytics for the last 4–8 weeks and note when your audience is actually active.',
        'Test two or three candidate windows over consecutive weeks, keeping content format consistent.',
        'Keep the window that performs best for your goals (reach, clicks, or conversions), not just raw likes.',
      ],
      disclaimer: 'No posting window guarantees reach or engagement.',
    }
  }

  if (lowerCategory === 'health') {
    return {
      sources,
      dataBasis:
        'We prioritize peer-reviewed studies, systematic reviews, and position statements from professional bodies and government health agencies, then translate them into practical timing guidance.',
      evidenceNotes: [
        'Look for study design, sample size, and whether findings come from human trials, observational data, or expert consensus; these differ in strength of evidence.',
        'Statements marked as research findings are linked to sources; practical routines and "best time of day" suggestions are editorial interpretation where direct evidence is limited.',
      ],
      recommendationScope:
        'Timing advice describes general patterns for healthy adults unless a source specifies another population. Individual needs, medications, and medical conditions change the answer.',
      excludedFactors: [
        'Personal medical history, prescriptions, and interactions',
        'Condition-specific clinical guidelines',
        'Dosage or treatment decisions that require a clinician',
      ],
      selectionSteps: [
        'Check the linked source to see whether evidence supports the specific timing claim.',
        'Consider your own schedule, meals, and any medication timing your clinician has set.',
        'Track how you feel and any side effects for a couple of weeks before making it a habit.',
        'Ask a healthcare professional before changing a supplement or treatment routine, especially if you are pregnant, nursing, or managing a condition.',
      ],
      disclaimer:
        'This article is for informational purposes only and does not constitute medical advice. Consult a healthcare professional before making significant health changes.',
    }
  }

  if (lowerCategory === 'travel') {
    return {
      sources,
      dataBasis:
        'We compare official destination guidance, long-run seasonal climate patterns, public holiday calendars, and typical seasonal demand and price patterns. Where official bodies publish current advisories, those take precedence.',
      evidenceNotes: [
        'Official tourism and government links are provided so you can verify entry rules, seasonal closures, and safety advisories before booking.',
        'Weather and crowd descriptions summarize broad seasonal patterns; month-by-month price and crowd labels are editorial summaries unless a linked source publishes the underlying figures.',
      ],
      recommendationScope:
        'The recommended window describes the destination as a whole. Conditions vary by region, altitude, and island or inland location, and specific event dates move each year.',
      excludedFactors: [
        'Your exact travel dates, length of stay, and budget',
        'Major festivals, conferences, or closures in a given year',
        'Real-time flight and hotel prices, which change daily',
      ],
      selectionSteps: [
        'Pick your must-do activities first, then check which months offer the weather and crowd level they require.',
        'Check the official destination links for current entry rules, events, and closures.',
        'Compare flight and accommodation prices for your shortlisted months with flexible dates.',
        'If you must travel in a busier period, book ahead and build buffer days around weather-dependent plans.',
      ],
    }
  }

  if (lowerCategory === 'shopping') {
    return {
      sources,
      dataBasis:
        'We combine published retail calendar patterns, official inflation and price data where relevant, and consumer-protection guidance. Sale timing is compared against typical seasonal demand cycles.',
      evidenceNotes: [
        'Price-index links point to official statistics; retailer-specific discounts and sale dates are not guaranteed and should be verified at checkout.',
        'When a guide states a general deal window without a cited price series, that window is an editorial summary of recurring retail patterns.',
      ],
      recommendationScope:
        'General buying windows reflect typical U.S. retail cycles unless stated otherwise. Local taxes, stock levels, and model-year changes affect the real price.',
      excludedFactors: [
        'Live inventory and manufacturer rebates',
        'Regional or retailer-specific promotions',
        'Financing terms and credit offers',
      ],
      selectionSteps: [
        'Track the item’s price for several weeks before deciding whether a discount is real.',
        'Compare the seasonal window with your own urgency and any product-release cycle.',
        'Check the total cost, including shipping, installation, warranty, and return terms.',
        'Verify current offers directly with the retailer before purchasing.',
      ],
    }
  }

  return {
    sources,
    dataBasis:
      'We combine seasonal and calendar patterns with practical, verifiable guidance from official or established references where available.',
    evidenceNotes: [
      'Sourced claims are linked; practical routines and checklists are editorial recommendations.',
      'Conditions and local schedules change, so verify time-sensitive details before acting.',
    ],
    recommendationScope:
      'The suggested timing is a general reference for the stated season or routine, not a guarantee for every location or situation.',
    excludedFactors: [
      'Local climate or schedule differences',
      'Personal constraints and equipment',
      'Changes after the last reviewed date',
    ],
    selectionSteps: [
      'Identify the factors that matter most for your situation.',
      'Compare the suggested window with your local conditions and schedule.',
      'Adjust by a few days or hours where local constraints differ.',
      'Re-check the last reviewed date before relying on time-sensitive details.',
    ],
  }
}
