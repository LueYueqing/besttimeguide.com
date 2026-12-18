import type { Metadata } from 'next'
import Link from 'next/link'
import Navigation from '@/components/Navigation'
import Footer from '@/components/Footer'
import { AiTriggerWrapper } from '@/components/AiTriggerWrapper'
import { getHomePageData } from '@/lib/home'
import { getCurrentTimeInfo } from '@/lib/time-based-posts'
import { formatGuideTitle } from '@/lib/guide-seo'

const siteUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://besttimeguide.com').replace(/\/$/, '')

const homeJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: 'BestTimeGuide',
      url: siteUrl,
      description:
        'Best time to visit destinations worldwide, plus posting, health, shopping, and lifestyle timing guides.',
      inLanguage: 'en',
      publisher: { '@id': `${siteUrl}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': `${siteUrl}/#organization`,
      name: 'BestTimeGuide',
      url: siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/og-image.png`,
      },
    },
  ],
}

export const metadata: Metadata = {
  title: {
    absolute: 'Best Time to Visit Destinations Worldwide | BestTimeGuide',
  },
  description:
    'Find the best time to visit destinations by season, month, and country. Also browse when to post, take supplements, and buy with data-backed timing guides.',
  keywords: [
    'best time to visit',
    'best time to visit in december',
    'best time to visit usa',
    'best time to post',
    'best time to travel',
  ],
  openGraph: {
    title: 'Best Time to Visit Destinations Worldwide | BestTimeGuide',
    description:
      'Seasonal travel windows by destination, plus posting, health, shopping, and lifestyle timing guides.',
    type: 'website',
    url: process.env.NEXT_PUBLIC_APP_URL || 'https://besttimeguide.com',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Best Time to Visit Destinations Worldwide',
      },
    ],
  },
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
}

// Trending guides (most popular)
const trendingGuides = [
  { title: 'Best Time to Visit Japan', href: '/best-time-to-visit-japan', category: 'Travel', searchVolume: '90.5K' },
  { title: 'Best Time to Post on Instagram', href: '/best-time-to-post-on-instagram', category: 'Social Media', searchVolume: '60.5K' },
  { title: 'Best Time to Post on TikTok', href: '/best-time-to-post-on-tiktok', category: 'Social Media', searchVolume: '60.5K' },
  { title: 'Best Time to Visit Hawaii', href: '/best-time-to-visit-hawaii', category: 'Travel', searchVolume: '22.2K' },
  { title: 'Best Time to Take Creatine', href: '/best-time-to-take-creatine', category: 'Health', searchVolume: '12.1K' },
  { title: 'Best Time to Buy a Car', href: '/best-time-to-buy-a-car', category: 'Shopping', searchVolume: '12.1K' },
  { title: 'Best Time to Visit Iceland', href: '/best-time-to-visit-iceland', category: 'Travel', searchVolume: '14.8K' },
  { title: 'Best Time to Visit Thailand', href: '/best-time-to-visit-thailand', category: 'Travel', searchVolume: '12.1K' },
  { title: 'Best Time to Buy Plane Tickets', href: '/best-time-to-buy-plane-tickets', category: 'Shopping', searchVolume: '9.9K' },
  { title: 'Best Time to Visit Italy', href: '/best-time-to-visit-italy', category: 'Travel', searchVolume: '9.9K' },
  { title: 'Best Time to Take Vitamin D', href: '/best-time-to-take-vitamin-d', category: 'Health', searchVolume: '8.1K' },
  { title: 'Best Time to Water Grass', href: '/best-time-to-water-grass', category: 'Lifestyle', searchVolume: '4.4K' },
]

const browseCategoryMeta = [
  { name: 'Travel', href: '/category/travel', slug: 'travel' },
  { name: 'Social Media', href: '/category/social-media', slug: 'social-media' },
  { name: 'Health', href: '/category/health', slug: 'health' },
  { name: 'Shopping', href: '/category/shopping', slug: 'shopping' },
  { name: 'Lifestyle', href: '/category/lifestyle', slug: 'lifestyle' },
]

function CoverThumb({ title }: { title: string }) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-100 to-neutral-200">
      <span className="sr-only">{title}</span>
    </div>
  )
}

export default async function HomePage() {
  // 从缓存获取首页数据（1小时缓存）
  const homeData = await getHomePageData()
  const {
    travelPosts,
    socialMediaPosts,
    healthPosts,
    seasonPosts,
    monthPosts,
    weekPosts,
    publishedCount,
    categoryCounts,
  } = homeData

  const browseCategories = browseCategoryMeta.map((category) => ({
    ...category,
    count: categoryCounts[category.slug] || 0,
  }))
  const hasTimeBased =
    seasonPosts.length > 0 || monthPosts.length > 0 || weekPosts.length > 0
  
  // 获取当前时间信息
  const timeInfo = getCurrentTimeInfo()
  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <Navigation />

      {/* Main Content - wikiHow style */}
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Hero Section - focused on best time to visit */}
        <section className="mb-12 py-8">
          <h1 className="text-4xl md:text-5xl font-bold text-neutral-900 mb-6 text-center">
            Best Time to Visit Destinations Worldwide
          </h1>
          <div className="wikihow-text-standard text-lg max-w-3xl mx-auto space-y-4 text-left">
            <p>
              Crowds, weather, and prices decide the best time to visit a place. Start with a destination guide, then refine by month or season when you need a narrower window.
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li><Link href="/category/travel" className="text-primary-700 hover:underline">All travel timing guides</Link></li>
              <li><Link href="/best-time-to-visit-japan" className="text-primary-700 hover:underline">Best time to visit Japan</Link></li>
              <li><Link href="/best-time-to-visit-iceland" className="text-primary-700 hover:underline">Best time to visit Iceland</Link></li>
              <li><Link href="/best-time-to-visit-italy" className="text-primary-700 hover:underline">Best time to visit Italy</Link></li>
              <li><Link href="/best-time-to-visit-hawaii" className="text-primary-700 hover:underline">Best time to visit Hawaii</Link></li>
              <li><Link href="/best-time-to-visit-thailand" className="text-primary-700 hover:underline">Best time to visit Thailand</Link></li>
              <li><Link href="/best-time-to-visit-china" className="text-primary-700 hover:underline">Best time to visit China</Link></li>
            </ul>
            <p>
              Looking for another kind of timing? Use these category entries:
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li><Link href="/category/social-media" className="text-primary-700 hover:underline">Best time to post</Link> — Instagram, TikTok, and weekday windows</li>
              <li><Link href="/category/health" className="text-primary-700 hover:underline">Best time to take</Link> — supplements and daily routines</li>
              <li><Link href="/category/shopping" className="text-primary-700 hover:underline">Best time to buy</Link> — cars, flights, and deal calendars</li>
              <li><Link href="/category/lifestyle" className="text-primary-700 hover:underline">Lifestyle timing</Link> — watering, planting, and everyday jobs</li>
            </ul>
          </div>

          {/* Quick Stats — real published counts */}
          <div className="wikihow-stats">
            <div className="wikihow-stat-item">
              <div className="wikihow-stat-number">{publishedCount}</div>
              <div className="wikihow-stat-label">Published Guides</div>
            </div>
            <div className="wikihow-stat-item">
              <div className="wikihow-stat-number">{categoryCounts.travel || 0}</div>
              <div className="wikihow-stat-label">Travel Guides</div>
            </div>
            <div className="wikihow-stat-item">
              <div className="wikihow-stat-number">5</div>
              <div className="wikihow-stat-label">Categories</div>
            </div>
          </div>

          {/* Search Box - wikiHow style */}
          <form action="/search" method="get" className="wikihow-search-box">
            <input
              type="search"
              name="q"
              placeholder="Search for best time to..."
              className="wikihow-search-input"
              required
            />
            <button 
              type="submit" 
              className="wikihow-search-icon cursor-pointer"
              aria-label="Search"
            >
              <svg
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </form>
        </section>

        {/* Trending Now Section - wikiHow style */}
        <section className="mb-12">
          <div className="wikihow-heading-group">
            <h2 className="wikihow-heading wikihow-heading-h2">Trending Now</h2>
            <Link href="/trending" className="wikihow-link-standard wikihow-text-small">
              See more trending <span className="ml-1">→</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trendingGuides.slice(0, 6).map((guide, index) => (
              <Link
                key={guide.href}
                href={guide.href}
                className="group wikihow-list-item"
              >
                <div className="wikihow-list-item-number">{index + 1}</div>
                <div className="wikihow-list-item-content">
                  <h3 className="wikihow-list-item-title">
                    {guide.title}
                  </h3>
                  <div className="wikihow-list-item-meta">
                    <span className="wikihow-badge">{guide.category}</span>
                    <span className="ml-2">{guide.searchVolume}/mo</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Time-Based Best Guides — only render columns that have posts */}
        {hasTimeBased && (
          <section className="mb-12">
            <h2 className="wikihow-heading wikihow-heading-h2 mb-6">Best Time for Right Now</h2>
            <div className={`grid grid-cols-1 gap-6 ${[seasonPosts.length > 0, monthPosts.length > 0, weekPosts.length > 0].filter(Boolean).length > 1 ? 'md:grid-cols-2 lg:grid-cols-3' : ''}`}>
              {seasonPosts.length > 0 && (
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-6 border-2 border-green-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="wikihow-heading wikihow-heading-h3 text-green-800">
                      Best for {timeInfo.seasonName}
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {seasonPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/${post.slug}`}
                        className="block bg-white rounded-lg p-3 hover:shadow-md hover:border-green-400 border border-transparent transition-all"
                      >
                        <h4 className="wikihow-link-standard font-semibold text-sm line-clamp-2">
                          {formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                        </h4>
                        {post.description ? (
                          <p className="wikihow-text-small text-neutral-600 mt-1 line-clamp-2">
                            {post.description}
                          </p>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {monthPosts.length > 0 && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border-2 border-blue-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="wikihow-heading wikihow-heading-h3 text-blue-800">
                      Best for {timeInfo.monthName}
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {monthPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/${post.slug}`}
                        className="block bg-white rounded-lg p-3 hover:shadow-md hover:border-blue-400 border border-transparent transition-all"
                      >
                        <h4 className="wikihow-link-standard font-semibold text-sm line-clamp-2">
                          {formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                        </h4>
                        {post.description ? (
                          <p className="wikihow-text-small text-neutral-600 mt-1 line-clamp-2">
                            {post.description}
                          </p>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {weekPosts.length > 0 && (
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-6 border-2 border-purple-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="wikihow-heading wikihow-heading-h3 text-purple-800">
                      Best for This Week
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {weekPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/${post.slug}`}
                        className="block bg-white rounded-lg p-3 hover:shadow-md hover:border-purple-400 border border-transparent transition-all"
                      >
                        <h4 className="wikihow-link-standard font-semibold text-sm line-clamp-2">
                          {formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                        </h4>
                        {post.description ? (
                          <p className="wikihow-text-small text-neutral-600 mt-1 line-clamp-2">
                            {post.description}
                          </p>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Two Column Layout - wikiHow style */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Browse By Category Section */}
            <section>
              <h2 className="wikihow-heading wikihow-heading-h2 mb-6">Browse By Category</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {browseCategories.map((category) => (
                  <Link
                    key={category.href}
                    href={category.href}
                    className="group wikihow-card text-center hover:border-wikihow-green-400 transition-all border-2 border-wikihow-green-400"
                  >
                    <h3 className="wikihow-heading wikihow-heading-h3 mb-1 wikihow-link-standard group-hover:text-wikihow-linkHover transition-colors">
                      {category.name}
                    </h3>
                    <p className="wikihow-text-small">{category.count} guide{category.count === 1 ? '' : 's'}</p>
                  </Link>
                ))}
              </div>
            </section>

            {/* Featured Travel Guides */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="wikihow-heading wikihow-heading-h2">Travel Guides</h2>
                <Link href="/category/travel" className="wikihow-link-standard font-semibold wikihow-text-small">
                  View All →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {travelPosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={`/${post.slug}`}
                    className="group bg-white rounded-lg shadow-sm border border-neutral-200 overflow-hidden hover:shadow-md hover:border-wikihow-green-400 transition-all"
                  >
                    <div className="w-full h-48 bg-neutral-100 overflow-hidden">
                      {post.coverImage ? (
                        <img
                          src={post.coverImage}
                          alt={formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                          width={750}
                          height={500}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <CoverThumb title={formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)} />
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="wikihow-heading wikihow-heading-h3 mb-2 wikihow-link-standard group-hover:text-wikihow-linkHover transition-colors line-clamp-2">
                        {formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                      </h3>
                      {post.description && (
                        <p className="wikihow-text wikihow-text-small line-clamp-2">
                          {post.description}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Featured Social Media Guides */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="wikihow-heading wikihow-heading-h2">Social Media Guides</h2>
                <Link href="/category/social-media" className="wikihow-link-standard font-semibold wikihow-text-small">
                  View All →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {socialMediaPosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={`/${post.slug}`}
                    className="group bg-white rounded-lg shadow-sm border border-neutral-200 overflow-hidden hover:shadow-md hover:border-wikihow-green-400 transition-all"
                  >
                    <div className="w-full h-48 bg-neutral-100 overflow-hidden">
                      {post.coverImage ? (
                        <img
                          src={post.coverImage}
                          alt={formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                          width={750}
                          height={500}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <CoverThumb title={formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)} />
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="wikihow-heading wikihow-heading-h3 mb-2 wikihow-link-standard group-hover:text-wikihow-linkHover transition-colors line-clamp-2">
                        {formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                      </h3>
                      {post.description && (
                        <p className="wikihow-text wikihow-text-small line-clamp-2">
                          {post.description}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Featured Health Guides */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="wikihow-heading wikihow-heading-h2">Health Guides</h2>
                <Link href="/category/health" className="wikihow-link-standard font-semibold wikihow-text-small">
                  View All →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {healthPosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={`/${post.slug}`}
                    className="group bg-white rounded-lg shadow-sm border border-neutral-200 overflow-hidden hover:shadow-md hover:border-wikihow-green-400 transition-all"
                  >
                    <div className="w-full h-48 bg-neutral-100 overflow-hidden">
                      {post.coverImage ? (
                        <img
                          src={post.coverImage}
                          alt={formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                          width={750}
                          height={500}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <CoverThumb title={formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)} />
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="wikihow-heading wikihow-heading-h3 mb-2 wikihow-link-standard group-hover:text-wikihow-linkHover transition-colors line-clamp-2">
                        {formatGuideTitle(post.title, 'updatedAt' in post ? post.updatedAt : undefined)}
                      </h3>
                      {post.description && (
                        <p className="wikihow-text wikihow-text-small line-clamp-2">
                          {post.description}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar - wikiHow style */}
          <aside className="lg:col-span-1 space-y-6">
            {/* Trust Section - wikiHow style */}
            <div className="wikihow-sidebar-box">
              <h3 className="wikihow-sidebar-title">
                BestTimeGuide is an award-winning website where trusted research and expert knowledge come together.
              </h3>
              <p className="wikihow-text-standard mb-4">
                Since 2025, BestTimeGuide has helped millions of people find the best time for everything. We work with credentialed experts and data-driven research to create the most reliable timing guides on the Internet.
              </p>
              <div className="space-y-3">
                <div className="flex items-center gap-2 wikihow-text-standard">
                  <span className="text-wikihow-linkHover font-bold">✓</span>
                  <span><strong>Authoritative</strong> - {publishedCount} published guides</span>
                </div>
                <div className="flex items-center gap-2 wikihow-text-standard">
                  <span className="text-wikihow-linkHover font-bold">✓</span>
                  <span><strong>Trustworthy</strong> - Expert-reviewed content</span>
                </div>
                <div className="flex items-center gap-2 wikihow-text-standard">
                  <span className="text-wikihow-linkHover font-bold">✓</span>
                  <span><strong>Comprehensive</strong> - Covering all timing needs</span>
                </div>
              </div>
            </div>

            {/* Quick Links - wikiHow style */}
            <div className="wikihow-sidebar-box">
              <h3 className="wikihow-sidebar-title">Quick Links</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/category/travel" className="wikihow-link-standard">
                    Travel Guides
                  </Link>
                </li>
                <li>
                  <Link href="/category/social-media" className="wikihow-link-standard">
                    Social Media Timing
                  </Link>
                </li>
                <li>
                  <Link href="/category/health" className="wikihow-link-standard">
                    Health & Supplements
                  </Link>
                </li>
                <li>
                  <Link href="/category/shopping" className="wikihow-link-standard">
                    Shopping Deals
                  </Link>
                </li>
                <li>
                  <Link href="/category/lifestyle" className="wikihow-link-standard">
                    Lifestyle Tips
                  </Link>
                </li>
              </ul>
            </div>

            {/* Popular Searches - wikiHow style */}
            <div className="wikihow-sidebar-box">
              <h3 className="wikihow-sidebar-title">Popular Searches</h3>
              <div className="flex flex-wrap gap-2">
                {trendingGuides.slice(0, 8).map((guide) => (
                  <Link
                    key={guide.href}
                    href={guide.href}
                    className="px-3 py-1 bg-white border border-wikihow-green-200 rounded wikihow-text-small hover:border-wikihow-green-400 wikihow-link-standard transition-colors"
                  >
                    {guide.title.replace('Best Time to ', '')}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* AI 改写触发器 - 只在2026年3月1日前管理员访问时触发 */}
      <AiTriggerWrapper />
      
      <Footer variant="full" />
    </div>
  )
}
