import { prisma } from './prisma'
import { REDIRECTED_SLUGS } from './guide-seo'
import { pickTimely, timelySlugs } from './timely-guides'
import { resolveCoverImage } from './guide-covers'

export interface TimeBasedPost {
  id: number
  slug: string
  title: string
  description: string
  category: string
  coverImage?: string | null
  viewCount: number
}

// 获取当前季节（北半球）
function getCurrentSeason(): string {
  const month = new Date().getMonth() + 1
  
  if (month >= 3 && month <= 5) return 'spring'
  if (month >= 6 && month <= 8) return 'summer'
  if (month >= 9 && month <= 11) return 'autumn'
  return 'winter'
}

// 获取当前月份
function getCurrentMonth(): string {
  const months = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ]
  return months[new Date().getMonth()]
}

// 获取当前周数
function getCurrentWeekNumber(): number {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7)
  const week1 = new Date(date.getFullYear(), 0, 4)
  const weekNumber = 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7)
  return weekNumber
}

// 解析tags
function parseTags(tags: string | null | undefined): string[] {
  if (!tags) return []
  try {
    const parsed = JSON.parse(tags)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return tags.split(',').map(t => t.trim()).filter(t => t.length > 0)
  }
}

function isTimingGuide(slug: string, title: string): boolean {
  const hay = `${slug} ${title}`.toLowerCase()
  return /best-time|best time|when-is|when is|when to|best day|best month/.test(hay)
}

function toTimeBasedPost(article: any): TimeBasedPost {
  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    description: article.description || '',
    category: article.category.name,
    coverImage: resolveCoverImage(article.coverImage),
    viewCount: article.viewCount,
  }
}

// 获取本季、本月、本周推荐文章（三栏不重复）
export async function getTimelyPosts(limit: number = 4): Promise<{ season: TimeBasedPost[]; month: TimeBasedPost[]; week: TimeBasedPost[] }> {
  try {
    const time = getCurrentTimeInfo()
    const articles = await prisma.article.findMany({
      where: {
        published: true,
        publishedAt: { lte: new Date() },
        slug: { notIn: REDIRECTED_SLUGS },
        OR: [
          { slug: { in: timelySlugs() } },
          { tags: { contains: `season-${time.season}` } },
          { tags: { contains: `month-${time.month}` } },
        ],
      },
      select: { id: true, slug: true, title: true, description: true, coverImage: true, viewCount: true, tags: true, category: { select: { name: true } } },
      orderBy: [{ viewCount: 'desc' }, { publishedAt: 'desc' }],
    })
    const candidates = articles
      .filter((article) => isTimingGuide(article.slug, article.title))
      .map((article) => ({ ...toTimeBasedPost(article), tags: parseTags(article.tags) }))
    const picked = pickTimely(candidates, time, limit)
    const strip = (list: typeof candidates) => list.map(({ tags, ...post }) => post)
    return { season: strip(picked.season), month: strip(picked.month), week: strip(picked.week) }
  } catch (error) {
    console.error('Error fetching timely posts:', error)
    return { season: [], month: [], week: [] }
  }
}

// 获取当前时间信息（用于显示）
export function getCurrentTimeInfo() {
  const season = getCurrentSeason()
  const month = getCurrentMonth()
  const weekNumber = getCurrentWeekNumber()
  
  const seasonNames: Record<string, string> = {
    spring: 'Spring',
    summer: 'Summer',
    autumn: 'Autumn',
    winter: 'Winter',
  }
  
  const monthNames: Record<string, string> = {
    january: 'January',
    february: 'February',
    march: 'March',
    april: 'April',
    may: 'May',
    june: 'June',
    july: 'July',
    august: 'August',
    september: 'September',
    october: 'October',
    november: 'November',
    december: 'December',
  }
  
  return {
    season: season,
    seasonName: seasonNames[season],
    month: month,
    monthName: monthNames[month],
    weekNumber: weekNumber,
  }
}
