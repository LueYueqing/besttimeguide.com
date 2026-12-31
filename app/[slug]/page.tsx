import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Navigation from '../../components/Navigation'
import Footer from '../../components/Footer'
import GuideCover from '@/components/GuideCover'
import ShareButtons from '../../components/ShareButtons'
import ArticleFeedback from '../../components/ArticleFeedback'
import { getPostBySlug, getAllPosts, getRelatedPosts, type BlogPost } from '@/lib/blog'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import ArticleViewTracker from '../../components/ArticleViewTracker'
import ArticleViewCount from '../../components/ArticleViewCount'
import EditArticleButton from '../../components/EditArticleButton'
import DownloadPDFButton from '../../components/DownloadPDFButton'
import {
  SITE_URL,
  authorPath,
  categoryPath,
  extractFaq,
  formatGuideTitle,
  visibleTags,
} from '@/lib/guide-seo'
import { guideDescription } from '@/lib/guide-content'
import { guideMethodology } from '@/lib/guide-geo'

interface ArticlePageProps {
  params: Promise<{ slug: string }>
}

// 完全禁用自动刷新，只使用 on-demand revalidation（按需重新生成）
// 只有在后台主动请求时（文章更新、AI 改写完成）才会重新生成内容
// 这样可以完全避免数据库的定期查询负担
// 注意：不设置 revalidate 或设置为很大的值，配合 on-demand revalidation 使用
export const revalidate = false // Next.js 15 支持 false 来禁用自动刷新

// 允许动态参数：即使 slug 不在 generateStaticParams 中，也会在运行时动态生成
// 这对于构建后新创建的文章很重要，避免 404 错误
export const dynamicParams = true

export async function generateStaticParams() {
  try {
    const posts = await getAllPosts()
    return posts.map((post) => ({
      slug: post.slug,
    }))
  } catch (error) {
    console.error('[generateStaticParams] Error fetching posts:', error)
    // 如果获取失败，返回空数组，让所有路由都动态生成
    return []
  }
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params
  const postResult = await getPostBySlug(slug)

  // 检查是否是数据库错误或文章不存在
  if (!postResult || ('error' in postResult && postResult.error === 'DATABASE_ERROR')) {
    return {
      title: 'Article Not Found',
    }
  }

  // 此时 postResult 一定是 BlogPost（已经过滤了错误情况）
  const post = postResult as BlogPost
  const pageTitle = formatGuideTitle(post.title, post.updatedAt)
  const title =
    pageTitle.length > 60 ? `${pageTitle.slice(0, 59).trimEnd()}…` : pageTitle
  const pageUrl = `${SITE_URL}/${slug}`
  const image = post.coverImage || `${SITE_URL}/og-image.png`
  const summary = guideDescription(post.description, post.content)

  return {
    title,
    description: summary,
    keywords: visibleTags(post.tags).join(', '),
    authors: [{ name: post.author, url: `${SITE_URL}${authorPath(post.author, post.authorId)}` }],
    openGraph: {
      title: pageTitle,
      description: summary,
      type: 'article',
      url: pageUrl,
      publishedTime: post.date,
      modifiedTime: post.updatedAt,
      authors: [post.author],
      tags: visibleTags(post.tags),
      images: [{ url: image, alt: pageTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: summary,
      images: [image],
    },
    alternates: {
      canonical: pageUrl,
    },
  }
}

// Helper function to format date safely
function formatDate(dateString: string): string {
  if (!dateString) return 'Date not available'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return 'Date not available'
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

// 提取标题用于生成目录
function extractHeadings(content: string): Array<{ level: number; text: string; id: string }> {
  const headingRegex = /^(#{1,3})\s+(.+)$/gm
  const headings: Array<{ level: number; text: string; id: string }> = []
  let match

  while ((match = headingRegex.exec(content)) !== null) {
    const level = match[1].length
    let text = match[2].trim()

    // 移除 TOC 文本中的 Markdown 格式
    // 移除加粗/斜体 (**text**, __text__, *text*, _text_)
    text = text.replace(/([*_]{1,3})(.*?)\1/g, '$2')
    // 移除链接 [text](url)
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // 移除行内代码 `text`
    text = text.replace(/`([^`]+)`/g, '$1')
    // 移除末尾的 # (标准 Markdown 标题可能以 # 结尾)
    text = text.replace(/\s+#+$/, '')

    const id = text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
    headings.push({ level, text, id })
  }

  return headings
}

function TableOfContents({
  headings,
  className,
  summaryClassName,
}: {
  headings: Array<{ level: number; text: string; id: string }>
  className: string
  summaryClassName: string
}) {
  return (
    <details
      className={className}
      {...(headings.length <= 6 ? { open: true } : {})}
    >
      <summary className={summaryClassName}>
        <span>On this page</span>
        <svg
          className="w-4 h-4 flex-shrink-0 transition-transform group-open:rotate-180"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </summary>
      <nav className="space-y-2 mt-4">
        {headings.map((heading, index) => (
          <a
            key={index}
            href={`#${heading.id}`}
            className={`block text-sm hover:text-primary-600 transition-colors ${
              heading.level === 2 ? 'text-neutral-700' : 'text-neutral-600 ml-4'
            }`}
          >
            {heading.text}
          </a>
        ))}
      </nav>
    </details>
  )
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params
  // 使用 unstable_cache 和 cache tag，便于精确控制缓存
  const postResult = await getPostBySlug(slug)

  // 检查是否是数据库连接错误
  if (postResult && 'error' in postResult && postResult.error === 'DATABASE_ERROR') {
    // 数据库连接失败时，Next.js ISR 会自动使用之前生成的静态页面（如果存在）
    // 但如果静态页面不存在或已过期，我们需要显示错误页面
    // 这里我们让 Next.js 的 ISR 机制处理，它会自动使用缓存的静态页面
    // 如果缓存也不存在，则显示 404
    console.warn(`[ArticlePage] Database connection error for ${slug}, ISR will use cached page if available`)
    notFound() // 这会触发 Next.js 使用缓存的静态页面（如果存在）
  }

  // 如果文章不存在
  if (!postResult || 'error' in postResult) {
    notFound()
  }

  const post = postResult
  const pageTitle = formatGuideTitle(post.title, post.updatedAt)
  const pageUrl = `${SITE_URL}/${slug}`
  const image = post.coverImage || `${SITE_URL}/og-image.png`
  const tags = visibleTags(post.tags)
  const methodology = guideMethodology(post.slug, post.category)
  const faq = extractFaq(post.content)
  const authorUrl = `${SITE_URL}${authorPath(post.author, post.authorId)}`
  const categoryUrl = `${SITE_URL}${categoryPath(post.category)}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: pageTitle,
        description: guideDescription(post.description, post.content),
        image,
        datePublished: post.date,
        dateModified: post.updatedAt,
        author: { '@type': 'Person', name: post.author, url: authorUrl },
        publisher: {
          '@type': 'Organization',
          name: 'BestTimeGuide',
          url: SITE_URL,
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/og-image.png` },
        },
        mainEntityOfPage: pageUrl,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: post.category, item: categoryUrl },
          { '@type': 'ListItem', position: 3, name: pageTitle, item: pageUrl },
        ],
      },
      ...(faq.length
        ? [{
            '@type': 'FAQPage',
            mainEntity: faq.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: { '@type': 'Answer', text: item.answer },
            })),
          }]
        : []),
    ],
  }

  const relatedPosts = await getRelatedPosts(post.id)

  // 处理内容：移除第一个与文章标题相同的 h1 标题，避免重复显示
  let processedContent = post.content
  // 转义标题中的特殊字符，用于正则匹配
  const escapedTitle = post.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // 匹配开头的 # 标题（可能包含空格和换行）
  const titleRegex = new RegExp(`^#\\s+${escapedTitle}\\s*$`, 'm')
  if (titleRegex.test(processedContent)) {
    processedContent = processedContent.replace(titleRegex, '').trim()
  } else {
    // 如果精确匹配失败，尝试匹配第一个 h1 标题（更宽松的匹配）
    const firstH1Match = processedContent.match(/^#\s+(.+?)\s*$/m)
    if (firstH1Match) {
      const firstH1Text = firstH1Match[1].trim()
      // 如果第一个 h1 标题与文章标题相同，移除它
      if (firstH1Text === post.title) {
        processedContent = processedContent.replace(/^#\s+.+?\s*$/m, '').trim()
      }
    }
  }

  // 目录只保留正文小标题。页内 H1 已经在页面顶部，再放进目录会和标题抢注意力。
  const headings = [
    ...extractHeadings(processedContent).filter((heading) => heading.level >= 2),
    { level: 2, text: 'Sources & Methodology', id: 'sources-and-methodology' },
    { level: 2, text: 'What This Recommendation Means', id: 'what-this-recommendation-means' },
  ]

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Navigation />
      <ArticleViewTracker slug={slug} />
      <EditArticleButton articleId={post.id} />

      {/* WikiHow Style Article Layout */}
      <article className="pt-16 pb-12">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* 主内容区域 */}
            <div className="flex-1 lg:max-w-3xl">
              {/* 面包屑导航 */}
              <nav className="mb-4 text-sm text-neutral-600">
                <Link href="/" className="hover:text-primary-600">Home</Link>
                <span className="mx-2">›</span>
                <Link href={categoryPath(post.category)} className="hover:text-primary-600">
                  {post.category}
                </Link>
                <span className="mx-2">›</span>
                <span className="text-neutral-900">{pageTitle}</span>
              </nav>

              {/* 文章标题 */}
              <h1 className="text-4xl lg:text-5xl font-bold text-neutral-900 mb-4 leading-tight">
                {pageTitle}
              </h1>

              {/* 文章元信息 */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6 text-sm text-neutral-600 border-b border-neutral-200 pb-4">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <Link href={authorPath(post.author, post.authorId)} className="hover:text-primary-600">By {post.author}</Link>
                </div>
                <span>•</span>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{post.readingTime} min read</span>
                </div>
                <span>•</span>
                <ArticleViewCount slug={slug} initialCount={post.viewCount} />
                <span>•</span>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>Published {formatDate(post.date)}</span>
                </div>
                <span>•</span>
                <div className="flex items-center gap-2">
                  <span>Updated {formatDate(post.updatedAt)}</span>
                </div>
              </div>

              {/* 文章描述 */}
              {post.description && (
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
                  <p className="text-neutral-700 leading-relaxed">{post.description}</p>
                </div>
              )}

              {/* 移动端目录：放在标题与摘要下方，让读者在开始阅读前就能看到章节导航 */}
              {headings.length > 0 && (
                <div className="lg:hidden">
                  <TableOfContents
                    headings={headings}
                    className="group bg-neutral-50 border border-neutral-200 rounded-lg p-4 mb-6"
                    summaryClassName="flex items-center justify-between text-base font-bold text-neutral-900 cursor-pointer list-none [&::-webkit-details-marker]:hidden"
                  />
                </div>
              )}

              {/* 文章内容 */}
              <div className="prose prose-lg max-w-none mb-8">
                <ReactMarkdown
                  remarkPlugins={[
                    remarkGfm,
                    // 移除内容中的第一个 h1 标题，避免与页面主标题重复
                    function removeFirstH1() {
                      return function (tree) {
                        const firstNode = tree.children[0]
                        // 检查第一个节点是否是 h1
                        if (firstNode && firstNode.type === 'heading' && firstNode.depth === 1) {
                          // 移除第一个 h1
                          tree.children.shift()
                        }
                      }
                    },
                  ]}
                  components={{
                    h2: ({ node, ...props }) => {
                      const text = String(props.children)
                      const id = text
                        .toLowerCase()
                        .replace(/[^\w\s-]/g, '')
                        .replace(/\s+/g, '-')
                        .replace(/-+/g, '-')
                        .trim()
                      return <h2 id={id} className="text-2xl font-bold text-neutral-900 mt-8 mb-4 pt-4 border-t border-neutral-200 scroll-mt-20" {...props} />
                    },
                    h3: ({ node, ...props }) => {
                      const text = String(props.children)
                      const id = text
                        .toLowerCase()
                        .replace(/[^\w\s-]/g, '')
                        .replace(/\s+/g, '-')
                        .replace(/-+/g, '-')
                        .trim()
                      return <h3 id={id} className="text-xl font-bold text-neutral-900 mt-6 mb-3 scroll-mt-20" {...props} />
                    },
                    p: ({ node, ...props }) => <p className="text-neutral-700 mb-4 leading-relaxed text-base" {...props} />,
                    ul: ({ node, ...props }) => <ul className="list-disc list-outside mb-4 space-y-2 text-neutral-700 pl-6" {...props} />,
                    ol: ({ node, ...props }) => <ol className="list-decimal list-outside mb-4 space-y-2 text-neutral-700 pl-6" {...props} />,
                    li: ({ node, ...props }) => <li className="mb-2" {...props} />,
                    a: ({ node, ...props }) => <a className="text-primary-600 hover:text-primary-700 underline" {...props} />,
                    code: ({ node, ...props }) => <code className="bg-neutral-100 text-primary-600 px-2 py-1 rounded text-sm font-mono" {...props} />,
                    blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-primary-500 pl-4 text-neutral-800 my-4 bg-neutral-50 py-3 pr-4 not-italic" {...props} />,
                    table: ({ node, ...props }) => (
                      <div className="overflow-x-auto mb-6">
                        <table className="w-full text-left text-sm border-collapse" {...props} />
                      </div>
                    ),
                    th: ({ node, ...props }) => <th className="border border-neutral-200 bg-neutral-50 px-3 py-2 font-semibold text-neutral-900" {...props} />,
                    td: ({ node, ...props }) => <td className="border border-neutral-200 px-3 py-2 align-top text-neutral-700" {...props} />,
                    img: ({ node, ...props }) => {
                      const src = typeof props.src === 'string' ? props.src : ''
                      const size = src ? post.imageSizes?.[src] : undefined
                      const altText = typeof props.alt === 'string' ? props.alt : ''
                      const alt = !altText || /^image\./i.test(altText) ? pageTitle : altText
                      return (
                        <img
                          {...props}
                          alt={alt}
                          width={size?.width || 1200}
                          height={size?.height || 800}
                          className="rounded-lg my-6 w-full h-auto"
                        />
                      )
                    },
                    strong: ({ node, children, ...props }) => {
                      const label = Array.isArray(children) ? children.join('') : String(children ?? '')
                      const isQuestion = /^Q:/i.test(label.trim())
                      return <strong className={isQuestion ? 'block mb-2 font-bold text-neutral-900' : 'font-bold text-neutral-900'} {...props}>{children}</strong>
                    },
                  }}
                >
                  {processedContent}
                </ReactMarkdown>
              </div>

              <section id="sources-and-methodology" className="border-t border-neutral-200 pt-6 mb-8">
                <h2 className="text-2xl font-bold text-neutral-900 mb-3">Sources &amp; Methodology</h2>
                <p className="text-sm text-neutral-600 mb-4">
                  Last reviewed: <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time>. Dates and conditions change, so check current official guidance before you book or change a routine.
                </p>
                <p className="text-neutral-700 mb-4">{methodology.dataBasis}</p>
                <h3 className="text-lg font-bold text-neutral-900 mb-2">Data-supported vs. editorial judgment</h3>
                <ul className="list-disc list-outside space-y-2 text-neutral-700 pl-6 mb-4">
                  {methodology.evidenceNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
                {methodology.sources.length > 0 && (
                  <>
                    <h3 className="text-lg font-bold text-neutral-900 mb-2">Sources &amp; original links</h3>
                    <ul className="list-disc list-outside space-y-2 text-neutral-700 pl-6">
                      {methodology.sources.map((source) => (
                        <li key={source.url}>
                          <a href={source.url} className="text-primary-600 hover:text-primary-700 underline" rel="noopener noreferrer">
                            {source.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {methodology.disclaimer && (
                  <p className="mt-4 bg-amber-50 border-l-4 border-amber-500 p-3 text-sm text-neutral-800">
                    {methodology.disclaimer}
                  </p>
                )}
              </section>

              <section id="what-this-recommendation-means" className="border-t border-neutral-200 pt-6 mb-8">
                <h2 className="text-2xl font-bold text-neutral-900 mb-3">What This Recommendation Means</h2>
                <p className="text-neutral-700 mb-4">{methodology.recommendationScope}</p>
                <h3 className="text-lg font-bold text-neutral-900 mb-2">Factors this guide does not include</h3>
                <ul className="list-disc list-outside space-y-2 text-neutral-700 pl-6 mb-4">
                  {methodology.excludedFactors.map((factor) => (
                    <li key={factor}>{factor}</li>
                  ))}
                </ul>
                <h3 className="text-lg font-bold text-neutral-900 mb-2">How to choose a time window for your own conditions</h3>
                <ol className="list-decimal list-outside space-y-2 text-neutral-700 pl-6">
                  {methodology.selectionSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </section>

              {/* 标签 */}
              {tags.length > 0 && (
                <div className="border-t border-neutral-200 pt-6 mb-8">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-neutral-700">Tags:</span>
                    {tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/tag/${tag.toLowerCase().replace(/\s+/g, '-')}`}
                        className="text-sm bg-neutral-100 text-neutral-700 px-3 py-1 rounded-full hover:bg-primary-100 hover:text-primary-700 transition-colors"
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* 相关文章 */}
              {relatedPosts.length > 0 && (
                <div className="border-t border-neutral-200 pt-8">
                  <h2 className="text-2xl font-bold text-neutral-900 mb-6">Related Articles</h2>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {relatedPosts.map((relatedPost) => (
                      <Link
                        key={relatedPost.slug}
                        href={`/${relatedPost.slug}`}
                        className="group bg-white rounded-lg shadow-sm border border-neutral-200 overflow-hidden hover:shadow-md hover:border-primary-300 transition-all"
                      >
                        <div className="w-full h-48 bg-neutral-100 overflow-hidden">
                          <GuideCover src={relatedPost.coverImage} title={formatGuideTitle(relatedPost.title, relatedPost.updatedAt)} category={relatedPost.category} />
                        </div>
                        <div className="p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded font-medium">
                              {relatedPost.category}
                            </span>
                            <span className="text-neutral-500 text-xs">{relatedPost.readingTime} min read</span>
                          </div>
                          <h3 className="text-lg font-bold text-neutral-900 mb-2 group-hover:text-primary-600 transition-colors line-clamp-2">
                            {formatGuideTitle(relatedPost.title, relatedPost.updatedAt)}
                          </h3>
                          {relatedPost.description && (
                            <p className="text-neutral-600 text-sm line-clamp-2">{relatedPost.description}</p>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 右侧边栏 - WikiHow Style */}
            <aside className="lg:w-80 flex-shrink-0">
              <div className="sticky top-20 space-y-6">
                {/* 桌面端目录；移动端使用摘要下方的可展开目录 */}
                {headings.length > 0 && (
                  <TableOfContents
                    headings={headings}
                    className="group hidden lg:block bg-neutral-50 border border-neutral-200 rounded-lg p-6"
                    summaryClassName="flex items-center justify-between text-lg font-bold text-neutral-900 cursor-pointer list-none [&::-webkit-details-marker]:hidden"
                  />
                )}

                {/* 下载PDF按钮 */}
                <DownloadPDFButton slug={slug} title={pageTitle} />

                {/* 分享按钮 */}
                <ShareButtons
                  url={`https://besttimeguide.com/${slug}`}
                  title={pageTitle}
                />

                {/* 文章反馈 */}
                <ArticleFeedback slug={slug} />

                {/* 分类相关文章 */}
                {relatedPosts.length > 0 && (
                  <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-6">
                    <h3 className="text-lg font-bold text-neutral-900 mb-4">More from {post.category}</h3>
                    <div className="space-y-4">
                      {relatedPosts.slice(0, 3).map((relatedPost) => (
                        <Link
                          key={relatedPost.slug}
                          href={`/${relatedPost.slug}`}
                          className="block group"
                        >
                          <h4 className="text-sm font-semibold text-neutral-900 group-hover:text-primary-600 transition-colors line-clamp-2">
                            {relatedPost.title}
                          </h4>
                          <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{relatedPost.description}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </article>

      <Footer variant="full" />
    </div>
  )
}
