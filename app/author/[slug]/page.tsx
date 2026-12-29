import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navigation from '@/components/Navigation'
import Footer from '@/components/Footer'
import { prisma } from '@/lib/prisma'
import { REDIRECTED_SLUGS, SITE_URL, formatGuideTitle, parseAuthorId } from '@/lib/guide-seo'

interface AuthorPageProps {
  params: Promise<{ slug: string }>
}

async function getAuthor(id: number) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      image: true,
      articles: {
        where: { published: true, publishedAt: { lte: new Date() }, slug: { notIn: REDIRECTED_SLUGS } },
        orderBy: { publishedAt: 'desc' },
        select: { slug: true, title: true, description: true, updatedAt: true, publishedAt: true },
      },
    },
  })
}

export async function generateMetadata({ params }: AuthorPageProps): Promise<Metadata> {
  const { slug } = await params
  const id = parseAuthorId(slug)
  const author = id ? await getAuthor(id) : null
  if (!author || author.articles.length === 0) {
    return { title: 'Author not found' }
  }
  const name = author.name || 'BestTimeGuide author'
  const description = `Timing guides written by ${name} on BestTimeGuide.`
  const url = `${SITE_URL}/author/${slug}`
  return {
    title: name,
    description,
    openGraph: { title: name, description, url, type: 'profile' },
    twitter: { card: 'summary', title: name, description },
    alternates: { canonical: url },
  }
}

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { slug } = await params
  const id = parseAuthorId(slug)
  const author = id ? await getAuthor(id) : null
  if (!author || author.articles.length === 0) notFound()

  const name = author.name || 'BestTimeGuide author'
  const url = `${SITE_URL}/author/${slug}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    url,
    image: author.image || undefined,
    worksFor: { '@type': 'Organization', name: 'BestTimeGuide', url: SITE_URL },
  }

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Navigation />
      <main className="container mx-auto px-4 py-16 max-w-4xl">
        <nav className="mb-6 text-sm text-neutral-600">
          <Link href="/" className="hover:text-primary-600">Home</Link>
          <span className="mx-2">›</span>
          <span className="text-neutral-900">{name}</span>
        </nav>
        <h1 className="text-4xl font-bold text-neutral-900 mb-3">{name}</h1>
        <p className="text-lg text-neutral-700 mb-8">
          {name} writes timing guides for BestTimeGuide, covering when to travel, post, buy, or take care of a routine.
        </p>
        <h2 className="text-2xl font-bold text-neutral-900 mb-4">Guides</h2>
        <ul className="space-y-4">
          {author.articles.map((article) => (
            <li key={article.slug}>
              <Link href={`/${article.slug}`} className="text-lg font-semibold text-primary-700 hover:text-primary-800">
                {formatGuideTitle(article.title, article.updatedAt.toISOString())}
              </Link>
              {article.description && <p className="text-neutral-600 mt-1">{article.description}</p>}
            </li>
          ))}
        </ul>
      </main>
      <Footer variant="full" />
    </div>
  )
}
