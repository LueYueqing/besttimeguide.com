import { prisma } from './prisma'
import { unstable_cache } from 'next/cache'
import { REDIRECTED_SLUGS, isRedirectedSlug } from './guide-seo'
import { prepareGuideContent } from './guide-content'
import { pickRelated } from './related-guides'
import { tagSlug, topicTags } from './topic-tags'
import { resolveCoverImage } from './guide-covers'

export interface BlogPost {
  id: number
  slug: string
  title: string
  description: string
  date: string
  author: string
  category: string
  tags: string[]
  content: string
  readingTime: number
  viewCount: number
  featured?: boolean
  coverImage?: string | null
  updatedAt: string
  authorId: number
  imageSizes?: Record<string, { width: number; height: number }>
}

// 计算阅读时间（基于平均阅读速度200字/分钟）
function calculateReadingTime(content: string): number {
  const wordsPerMinute = 200
  const words = content.split(/\s+/).length
  return Math.ceil(words / wordsPerMinute)
}

// 解析tags（从JSON字符串或数组）
function parseTags(tags: string | null | undefined): string[] {
  if (!tags) return []
  try {
    const parsed = JSON.parse(tags)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    // 如果不是JSON，尝试按逗号分割
    return tags.split(',').map(t => t.trim()).filter(t => t.length > 0)
  }
}

/** Public pages show topic tags; stored calendar tags remain in the database. */
function withTopicTags(post: BlogPost): BlogPost {
  return {
    ...post,
    tags: topicTags(post.slug, post.title, post.category, post.tags),
    coverImage: resolveCoverImage(post.coverImage),
  }
}

// 获取所有已发布的文章（供 sitemap / 列表使用）
export async function getAllPosts(): Promise<BlogPost[]> {
  try {
    // 使用 unstable_cache 包装查询，添加 cache tag 便于精确清除缓存
    const getCachedAllPosts = unstable_cache(
      async () => {
        const articles = await prisma.article.findMany({
          where: {
            published: true,
            publishedAt: { lte: new Date() },
          },
          include: {
            category: true,
            author: true,
          },
          orderBy: {
            publishedAt: 'desc',
          },
        })

        return articles.map((article) => ({
          id: article.id,
          slug: article.slug,
          title: article.title,
          description: article.description || '',
          date: article.publishedAt instanceof Date
            ? article.publishedAt.toISOString()
            : article.publishedAt || article.createdAt.toISOString(),
          author: article.author.name || article.author.email || 'besttimeguide.com Team',
          category: article.category.name,
          tags: parseTags(article.tags),
          content: article.content,
          readingTime: article.readingTime || calculateReadingTime(article.content),
          viewCount: article.viewCount || 0,
          featured: article.featured,
          coverImage: article.coverImage,
          updatedAt: article.updatedAt.toISOString(),
          authorId: article.author.id,
        }))
      },
      ['all-posts'],
      {
        tags: ['all-posts'],
        revalidate: false, // 禁用自动刷新，只使用 on-demand revalidation
      }
    )
    return (await getCachedAllPosts()).filter((post) => !isRedirectedSlug(post.slug)).map(withTopicTags)
  } catch (error) {
    console.error('Error fetching posts:', error)
    return []
  }
}

// 根据slug获取单篇文章
export async function getPostBySlug(slug: string): Promise<BlogPost | null | { error: 'DATABASE_ERROR' }> {
  try {


    const getCachedArticle = unstable_cache(
      async () => {
        // Cache key follows this function body, so article rewrites show up on the next deploy.
        return await prisma.article.findUnique({
          where: { slug },
          include: {
            category: true,
            author: true,
            images: { select: { r2Url: true, width: true, height: true } },
          },
        })
      },
      [`article-${slug}`],
      {
        tags: [`article-${slug}`],
      }
    )

    const article = await getCachedArticle()



    if (!article || !article.published) {

      return null
    }

    // 只在文章未发布时检查发布时间是否在未来（用于定时发布）
    // 已发布的文章不应该因为 publishedAt 在未来而被隐藏
    if (article.publishedAt && new Date(article.publishedAt) > new Date()) {

      // 注意：这里不返回 null，允许访问
    }

    return {
      id: article.id,
      slug: article.slug,
      title: article.title,
      description: article.description || '',
      date: article.publishedAt instanceof Date
        ? article.publishedAt.toISOString()
        : article.publishedAt || article.createdAt.toISOString(),
      author: article.author.name || article.author.email || 'besttimeguide.com Team',
      category: article.category.name,
      tags: topicTags(article.slug, article.title, article.category.name, parseTags(article.tags)),
      content: prepareGuideContent(article.slug, article.content),
      readingTime: article.readingTime || calculateReadingTime(article.content),
      viewCount: article.viewCount || 0,
      featured: article.featured,
      coverImage: resolveCoverImage(article.coverImage),
      updatedAt: article.updatedAt.toISOString(),
      authorId: article.author.id,
      imageSizes: Object.fromEntries(
        (article.images || [])
          .filter((image) => image.width && image.height)
          .map((image) => [image.r2Url, { width: image.width as number, height: image.height as number }])
      ),
    }
  } catch (error: any) {
    const isDatabaseError = error?.code && ['P1001', 'P1002', 'P1003'].includes(error.code)
    if (isDatabaseError) {
      console.warn(`[Blog] Database connection error for ${slug}`)
      return { error: 'DATABASE_ERROR' as const }
    }
    console.error(`Error reading post ${slug}:`, error)
    return null
  }
}

// 根据分类获取文章
export async function getPostsByCategory(categorySlug: string): Promise<BlogPost[]> {
  try {
    const category = await prisma.category.findUnique({
      where: { slug: categorySlug },
    })

    if (!category) {
      return []
    }

    const articles = await prisma.article.findMany({
      where: {
        categoryId: category.id,
        slug: { notIn: REDIRECTED_SLUGS },
        published: true,
        publishedAt: { lte: new Date() },
      },
      include: {
        category: true,
        author: true,
      },
      orderBy: {
        publishedAt: 'desc',
      },
    })

    return articles.map((article) => ({
      id: article.id,
      slug: article.slug,
      title: article.title,
      description: article.description || '',
      date: article.publishedAt instanceof Date
        ? article.publishedAt.toISOString()
        : article.publishedAt || article.createdAt.toISOString(),
      author: article.author.name || article.author.email || 'besttimeguide.com Team',
      category: article.category.name,
      tags: topicTags(article.slug, article.title, article.category.name, parseTags(article.tags)),
      content: article.content,
      readingTime: article.readingTime || calculateReadingTime(article.content),
      viewCount: article.viewCount || 0,
      featured: article.featured,
      coverImage: resolveCoverImage(article.coverImage),
      updatedAt: article.updatedAt.toISOString(),
      authorId: article.author.id,
    }))
  } catch (error) {
    console.error(`Error fetching posts by category ${categorySlug}:`, error)
    return []
  }
}

// 根据标签获取文章（支持 slug / Title Case / 原始标签名）
// 结果按标签缓存，并复用 all-posts 失效机制，避免每次请求全表扫描
export async function getPostsByTag(tag: string): Promise<BlogPost[]> {
  const tagKey = tagSlug(tag.replace(/%20/g, ' '))
  try {
    const getCachedTagPosts = unstable_cache(
      async () => {
        const candidates = (
          await prisma.article.findMany({
            where: { published: true, publishedAt: { lte: new Date() } },
            select: { id: true, slug: true, title: true, tags: true, category: { select: { name: true } } },
          })
        ).filter((article) => !isRedirectedSlug(article.slug))

        const matches = (tags: string[]) => tags.some((t) => typeof t === 'string' && tagSlug(t) === tagKey)
        let ids = candidates
          .filter((a) => matches(topicTags(a.slug, a.title, a.category.name, parseTags(a.tags))))
          .map((a) => a.id)
        // Older /tag/<month> links still resolve through the stored tags.
        if (ids.length === 0) {
          ids = candidates.filter((a) => matches(parseTags(a.tags))).map((a) => a.id)
        }
        if (ids.length === 0) return []

        // Tag cards only need metadata; avoid loading full markdown bodies for every match.
        const articles = await prisma.article.findMany({
          where: { id: { in: ids } },
          select: {
            id: true,
            slug: true,
            title: true,
            description: true,
            publishedAt: true,
            createdAt: true,
            updatedAt: true,
            readingTime: true,
            viewCount: true,
            featured: true,
            coverImage: true,
            tags: true,
            category: { select: { name: true } },
            author: { select: { id: true, name: true, email: true } },
          },
          orderBy: {
            publishedAt: 'desc',
          },
        })

        const missingReadingTimeIds = articles.filter((a) => !a.readingTime).map((a) => a.id)
        const readingTimeById = new Map<number, number>()
        if (missingReadingTimeIds.length > 0) {
          const bodies = await prisma.article.findMany({
            where: { id: { in: missingReadingTimeIds } },
            select: { id: true, content: true },
          })
          for (const body of bodies) {
            readingTimeById.set(body.id, calculateReadingTime(body.content))
          }
        }

        return articles
          .map((article) => ({
            id: article.id,
            slug: article.slug,
            title: article.title,
            description: article.description || '',
            date: article.publishedAt instanceof Date
              ? article.publishedAt.toISOString()
              : article.publishedAt || article.createdAt.toISOString(),
            author: article.author.name || article.author.email || 'besttimeguide.com Team',
            category: article.category.name,
            tags: parseTags(article.tags),
            content: '',
            readingTime: article.readingTime || readingTimeById.get(article.id) || 1,
            viewCount: article.viewCount || 0,
            featured: article.featured,
            coverImage: resolveCoverImage(article.coverImage),
            updatedAt: article.updatedAt.toISOString(),
            authorId: article.author.id,
          }))
      },
      ['posts-by-tag', tagKey],
      {
        tags: ['all-posts', `tag-${tagKey}`],
        revalidate: false,
      }
    )

    return await getCachedTagPosts()
  } catch (error) {
    console.error(`Error fetching posts by tag ${tag}:`, error)
    return []
  }
}

// 获取所有分类
export async function getAllCategories(): Promise<string[]> {
  try {
    const categories = await prisma.category.findMany({
      where: {
        articles: {
          some: {
            published: true,
            publishedAt: { lte: new Date() },
          },
        },
      },
      orderBy: {
        order: 'asc',
      },
    })

    return categories.map((cat) => cat.name)
  } catch (error) {
    console.error('Error fetching categories:', error)
    return []
  }
}

// 获取所有标签
export async function getAllTags(): Promise<string[]> {
  try {
    const articles = await prisma.article.findMany({
      where: {
        published: true,
        publishedAt: { lte: new Date() },
      },
      select: {
        slug: true,
        title: true,
        tags: true,
        category: { select: { name: true } },
      },
    })

    const allTags = new Set<string>()
    articles.forEach((article) => {
      topicTags(article.slug, article.title, article.category.name, parseTags(article.tags)).forEach((tag) => allTags.add(tag))
    })

    return Array.from(allTags).sort()
  } catch (error) {
    console.error('Error fetching tags:', error)
    return []
  }
}

const getGuideIndex = unstable_cache(
  async () => {
    const articles = await prisma.article.findMany({
      where: { published: true, publishedAt: { lte: new Date() } },
      select: { id: true, slug: true, title: true, tags: true, category: { select: { name: true } } },
    })
    return articles.map((a) => ({
      id: a.id,
      slug: a.slug,
      category: a.category.name,
      tags: topicTags(a.slug, a.title, a.category.name, parseTags(a.tags)),
    }))
  },
  ['guide-index'],
  // No time-based refresh here: it would also apply to the static article pages.
  { tags: ['all-posts'] }
)

/**
 * 获取相关文章：按共同主题标签挑选，其余位置在同分类内轮换。
 */
export async function getRelatedPosts(
  articleId: number,
  limit: number = 6
): Promise<BlogPost[]> {
  try {
    const index = await getGuideIndex()
    const current = index.find((guide) => guide.id === articleId)
    if (!current) return []

    const ids = pickRelated(current, index.filter((guide) => !isRedirectedSlug(guide.slug)), limit).map((g) => g.id)
    if (ids.length === 0) return []

    const articles = await prisma.article.findMany({
      where: { id: { in: ids }, published: true },
      include: { category: true, author: true },
    })

    return articles
      .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
      .map((article) => ({
        id: article.id,
        slug: article.slug,
        title: article.title,
        description: article.description || '',
        date: article.publishedAt instanceof Date
          ? article.publishedAt.toISOString()
          : article.publishedAt || article.createdAt.toISOString(),
        author: article.author.name || article.author.email || 'besttimeguide.com Team',
        category: article.category.name,
        tags: topicTags(article.slug, article.title, article.category.name, parseTags(article.tags)),
        content: article.content,
        readingTime: article.readingTime || calculateReadingTime(article.content),
        viewCount: article.viewCount || 0,
        featured: article.featured,
        coverImage: resolveCoverImage(article.coverImage),
        updatedAt: article.updatedAt.toISOString(),
        authorId: article.author.id,
      }))
  } catch (error) {
    console.error('Error fetching related posts:', error)
    return []
  }
}
