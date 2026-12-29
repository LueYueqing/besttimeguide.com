/**
 * 自动时间标签生成系统
 * 基于文章标题、分类和内容智能生成时间标签
 */

import { tagSlug, topicTags } from './topic-tags'

// 时间关键词映射（按整词匹配，避免 "may"、"photo"、"advice" 之类误判）
const TIME_KEYWORDS = {
  // 季节关键词
  spring: ['spring', 'cherry blossom', 'sakura', 'march', 'april', 'may'],
  summer: ['summer', 'june', 'july', 'august'],
  autumn: ['autumn', 'fall foliage', 'fall colors', 'in fall', 'in the fall', 'halloween', 'thanksgiving', 'september', 'october', 'november'],
  winter: ['winter', 'christmas', 'december', 'january', 'february'],
  
  // 月份关键词
  january: ['january'],
  february: ['february'],
  march: ['march'],
  april: ['april'],
  may: ['may'],
  june: ['june'],
  july: ['july'],
  august: ['august'],
  september: ['september'],
  october: ['october'],
  november: ['november', 'black friday'],
  december: ['december', 'christmas'],
  
  // 特定周数关键词（基于常见事件）
  week_47: ['thanksgiving', 'black friday'], // 11月下旬
  week_48: ['black friday', 'cyber monday'],
  week_51: ['christmas', 'holiday'],
  week_52: ['new year', 'christmas'],
}

// 分类到时间标签的默认映射
const CATEGORY_TIME_TAGS: { [key: string]: string[] } = {
  travel: ['spring', 'summer', 'autumn'], // 旅游适合春秋夏季
  shopping: ['winter', 'november', 'december'], // 购物适合冬季和年末
  health: ['spring', 'january'], // 健康适合春季和新年开始
  'social-media': ['summer', 'winter'], // 社交媒体适合夏季和冬季
  lifestyle: ['spring', 'autumn'], // 生活方式适合春秋
}

/**
 * 从文本中提取时间标签
 */
function mentions(lowerText: string, keyword: string): boolean {
  return new RegExp(`\\b${keyword}\\b`).test(lowerText)
}

/** Drop the modal verb "may" and the verb "march" while keeping month usage. */
function keepMonthUsage(text: string): string {
  return text
    .replace(/\b(may|march)\b/gi, (word, _w, offset: number) => {
      const before = text.slice(Math.max(0, offset - 20), offset).toLowerCase()
      const after = text.slice(offset + word.length, offset + word.length + 12).toLowerCase()
      const isMonth =
        /\b(in|early|mid|late|from|to|through|until|between|during|of)[\s-]+$/.test(before) ||
        /^\s*(\d|[-–—]|to\s+(june|april|july|august|september|october))/.test(after) ||
        (word[0] === 'M' && /[a-z,]\s+$/.test(before))
      return isMonth ? word : ''
    })
}

function extractTimeTagsFromText(text: string): string[] {
  const tags: Set<string> = new Set()
  const lowerText = keepMonthUsage(text).toLowerCase()

  // 提取季节标签
  for (const [season, keywords] of Object.entries(TIME_KEYWORDS)) {
    // 跳过非季节键
    if (['spring', 'summer', 'autumn', 'winter'].includes(season)) {
      if (keywords.some(keyword => mentions(lowerText, keyword))) {
        tags.add(season)
      }
    }
  }

  // 提取月份标签
  const months = ['january', 'february', 'march', 'april', 'may', 'june', 
                  'july', 'august', 'september', 'october', 'november', 'december']
  for (const month of months) {
    const keywords = (TIME_KEYWORDS as any)[month]
    if (keywords && keywords.some((keyword: string) => mentions(lowerText, keyword))) {
      tags.add(month)
    }
  }

  // 提取特定周数标签
  if (TIME_KEYWORDS.week_47.some(keyword => lowerText.includes(keyword))) {
    tags.add('week-47')
    tags.add('week-48')
  }
  if (TIME_KEYWORDS.week_51.some(keyword => lowerText.includes(keyword))) {
    tags.add('week-51')
  }
  if (TIME_KEYWORDS.week_52.some(keyword => lowerText.includes(keyword))) {
    tags.add('week-52')
  }

  return Array.from(tags)
}

/**
 * 根据分类获取默认时间标签
 */
function getTimeTagsByCategory(categoryName: string): string[] {
  const normalizedCategory = categoryName.toLowerCase()
  
  for (const [category, tags] of Object.entries(CATEGORY_TIME_TAGS)) {
    if (normalizedCategory.includes(category)) {
      return tags
    }
  }
  
  return []
}

/**
 * 智能生成时间标签
 * @param title 文章标题
 * @param content 文章内容
 * @param categoryName 分类名称（已废弃，保留参数兼容性）
 * @param existingTags 已有标签（可选）
 * @returns 生成的标签数组
 */
export function generateAutoTimeTags(
  title: string,
  content: string = '',
  categoryName: string = '',
  existingTags: string[] = []
): string[] {
  const derived = topicTags(tagSlug(title.split(/[:|?(]| - | – /)[0]), title, categoryName).map(tagSlug)
  // 发帖时段和服药时间与季节无关，只采用标题里明确写出的季节/月份
  const timeOfDayTopic = derived.includes('social-media') || derived.includes('health')
  const allText = timeOfDayTopic ? title : `${title}\n${content}`
  
  // 收集所有可能的时间标签
  const tagCandidates: Set<string> = new Set()
  
  // 1. 从标题和内容中提取（只提取实际在文本中提到的季节/月份）
  const textTags = extractTimeTagsFromText(allText)
  textTags.forEach(tag => tagCandidates.add(tag))
  
  // 4. 合并现有标签（移除旧的时间标签，保留新的）
  const seasons = ['spring', 'summer', 'autumn', 'winter']
  const months = ['january', 'february', 'march', 'april', 'may', 'june',
                 'july', 'august', 'september', 'october', 'november', 'december']
  const nonTimeTags = existingTags.filter(tag => 
    !seasons.includes(tag) && 
    !months.includes(tag) && 
    !tag.startsWith('week-')
  )
  
  const finalTags = [...derived, ...nonTimeTags, ...Array.from(tagCandidates)]
  
  // 去重
  return Array.from(new Set(finalTags))
}

/**
 * 增量更新时间标签
 * 在现有标签基础上添加新的时间标签
 */
export function updateTimeTags(
  existingTags: string[],
  title: string,
  content: string = '',
  categoryName: string = ''
): string[] {
  const seasons = ['spring', 'summer', 'autumn', 'winter']
  const months = ['january', 'february', 'march', 'april', 'may', 'june',
                 'july', 'august', 'september', 'october', 'november', 'december']
  
  // 保留所有非时间标签
  const nonTimeTags = existingTags.filter(tag => 
    !seasons.includes(tag) && 
    !months.includes(tag) && 
    !tag.startsWith('week-')
  )
  
  // 生成新的时间标签
  const newTimeTags = generateAutoTimeTags(title, content, categoryName, nonTimeTags)
  
  return newTimeTags
}

/**
 * 验证标签格式
 */
export function validateTimeTags(tags: string[]): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  const seasons = ['spring', 'summer', 'autumn', 'winter']
  const months = ['january', 'february', 'march', 'april', 'may', 'june',
                 'july', 'august', 'september', 'october', 'november', 'december']
  
  for (const tag of tags) {
    if (seasons.includes(tag)) {
      // 季节标签（无前缀）
      if (!seasons.includes(tag)) {
        errors.push(`Invalid season tag: ${tag}`)
      }
    } else if (months.includes(tag)) {
      // 月份标签（无前缀）
      if (!months.includes(tag)) {
        errors.push(`Invalid month tag: ${tag}`)
      }
    } else if (tag.startsWith('week-')) {
      // 周数标签（保留前缀）
      const week = parseInt(tag.replace('week-', ''), 10)
      if (isNaN(week) || week < 1 || week > 52) {
        errors.push(`Invalid week tag: ${tag}`)
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * 获取时间标签的描述
 */
export function getTimeTagDescription(tag: string): string {
  const seasonDescriptions: { [key: string]: string } = {
    'spring': 'Best time in Spring (March-May)',
    'summer': 'Best time in Summer (June-August)',
    'autumn': 'Best time in Autumn (September-November)',
    'winter': 'Best time in Winter (December-February)',
  }
  
  const monthDescriptions: { [key: string]: string } = {
    'january': 'Best time in January',
    'february': 'Best time in February',
    'march': 'Best time in March',
    'april': 'Best time in April',
    'may': 'Best time in May',
    'june': 'Best time in June',
    'july': 'Best time in July',
    'august': 'Best time in August',
    'september': 'Best time in September',
    'october': 'Best time in October',
    'november': 'Best time in November',
    'december': 'Best time in December',
  }
  
  // 季节描述
  if (seasonDescriptions[tag]) {
    return seasonDescriptions[tag]
  }
  
  // 月份描述
  if (monthDescriptions[tag]) {
    return monthDescriptions[tag]
  }
  
  // 周数描述
  if (tag.startsWith('week-')) {
    const week = tag.replace('week-', '')
    return `Best time in Week ${week}`
  }
  
  return tag
}
