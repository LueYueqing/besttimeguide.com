import type { Metadata } from 'next'
import Link from 'next/link'
import Navigation from '@/components/Navigation'
import Footer from '@/components/Footer'
import { SITE_URL } from '@/lib/guide-seo'

interface Question {
  question: string
  answer: string
  href?: string
  linkLabel?: string
}

const questions: Question[] = [
  {
    question: 'When is the best time to visit Japan?',
    answer:
      'Late March to early May and October to November are the most popular windows for mild weather, cherry blossoms, and autumn foliage. Expect higher prices and crowds around those peaks; the Japan guide breaks the year down by month.',
    href: '/best-time-to-visit-japan',
    linkLabel: 'Read the Japan timing guide',
  },
  {
    question: 'When is the best time to visit Italy?',
    answer:
      'April to June and September to October usually balance comfortable weather with smaller crowds than midsummer. Coastal and alpine areas differ, and major holidays and festivals can change local conditions.',
    href: '/best-time-to-visit-italy',
    linkLabel: 'Read the Italy timing guide',
  },
  {
    question: 'What season is best for Iceland or Hawaii?',
    answer:
      'Iceland is easiest to drive in summer, while winter is the season for northern lights and can bring road closures. Hawaii’s drier season generally runs from May to October, though rainfall and trade winds vary by island. Check each destination guide for the monthly breakdown.',
    href: '/best-time-to-visit-iceland',
    linkLabel: 'Read the Iceland timing guide',
  },
  {
    question: 'What is the best time to post on Instagram?',
    answer:
      'Published benchmarks are a starting point, not a guarantee: they vary by sample size, industry, and observation period. Use our Instagram guide for candidate windows, then compare them with your own analytics.',
    href: '/best-time-to-post-on-instagram',
    linkLabel: 'Read the Instagram posting guide',
  },
  {
    question: 'When should I publish a TikTok video?',
    answer:
      'Timing depends on when your followers are active and which content format you post. Start with the platform windows in our TikTok guide, then test two or three slots over several weeks and keep what performs best for your audience.',
    href: '/best-time-to-post-on-tiktok',
    linkLabel: 'Read the TikTok posting guide',
  },
  {
    question: 'How do I convert posting times across US East, US West, Europe, and Asia?',
    answer:
      'Pick the time zone your audience actually lives in, convert the candidate window from the source study into that local time, and check daylight saving changes. A window published in US Eastern time is three hours earlier in US Pacific time, for example. Verify against your own analytics because audience location matters more than your own clock.',
    href: '/category/social-media',
    linkLabel: 'Browse all social media timing guides',
  },
  {
    question: 'Should I take creatine before or after a workout?',
    answer:
      'Consistent daily intake matters more than the exact hour around training in the reviewed literature. Choose a time you can stick with and check the guide for the cited research and safety considerations.',
    href: '/best-time-to-take-creatine',
    linkLabel: 'Read the creatine timing guide',
  },
  {
    question: 'When is the best time to take vitamin D?',
    answer:
      'Vitamin D is fat-soluble, so it is commonly taken with a meal containing some fat to support absorption. Follow the dosage and timing advice of your clinician, especially if you have a medical condition or take other supplements.',
    href: '/best-time-to-take-vitamin-d',
    linkLabel: 'Read the vitamin D timing guide',
  },
  {
    question: 'When is the best time to buy a car?',
    answer:
      'End-of-month, end-of-quarter, and model-year changeover periods can improve negotiating room, but incentives and inventory vary by dealer and region. Compare the total out-the-door price rather than focusing on a single calendar date.',
    href: '/best-time-to-buy-a-car',
    linkLabel: 'Read the car buying guide',
  },
  {
    question: 'When are plane tickets cheapest to book?',
    answer:
      'There is no universal cheapest weekday or month for every route. Compare flexible dates, set a price alert, and factor in fare rules and seasonality for your specific origin and destination.',
    href: '/best-time-to-buy-plane-tickets',
    linkLabel: 'Read the plane ticket guide',
  },
  {
    question: 'What data are these best-time recommendations based on?',
    answer:
      'Every guide includes a Sources & Methodology section listing original links and separating sourced findings from editorial judgment. The method varies by topic: official tourism guidance and seasonal patterns for travel, published benchmarks for social media, peer-reviewed research and professional statements for health, and official price/consumer guidance for shopping.',
    href: '/about',
    linkLabel: 'Learn more about BestTimeGuide',
  },
  {
    question: 'Does a recommended time window apply to my region or situation?',
    answer:
      'Not always. Each guide states its scope and the factors it does not include, such as local climate, your own audience, or personal medical history, and gives steps to adjust the window to your conditions. For site questions, see our help FAQ.',
    href: '/help/faq',
    linkLabel: 'Visit the help FAQ',
  },
]

const description =
  'Direct answers to common best-time questions about travel, social media posting, supplements, and shopping, with links to full guides and methodology.'

export const metadata: Metadata = {
  title: 'Common Timing Questions & Answers | BestTimeGuide',
  description,
  alternates: { canonical: `${SITE_URL}/common-questions` },
  openGraph: {
    title: 'Common Timing Questions & Answers | BestTimeGuide',
    description,
    type: 'website',
    url: `${SITE_URL}/common-questions`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Common Timing Questions' }],
  },
  twitter: { card: 'summary_large_image', title: 'Common Timing Questions & Answers', description },
}

export default function CommonQuestionsPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Navigation />
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <nav className="mb-6 text-sm text-neutral-600">
          <Link href="/" className="hover:text-primary-600">Home</Link>
          <span className="mx-2">›</span>
          <span className="text-neutral-900">Common Questions</span>
        </nav>
        <h1 className="text-4xl font-bold text-neutral-900 mb-4">Common Timing Questions</h1>
        <p className="text-lg text-neutral-700 mb-8">
          Short answers to the questions readers ask most, with links to the full guides, sources, and methodology.
        </p>

        <div className="space-y-6">
          {questions.map((item) => (
            <section key={item.question} className="border-b border-neutral-200 pb-6">
              <h2 className="text-xl font-bold text-neutral-900 mb-2">{item.question}</h2>
              <p className="text-neutral-700 leading-relaxed mb-2">{item.answer}</p>
              {item.href && item.linkLabel && (
                <Link href={item.href} className="text-primary-700 hover:underline font-medium">
                  {item.linkLabel} →
                </Link>
              )}
            </section>
          ))}
        </div>

        <div className="mt-10 bg-neutral-50 border border-neutral-200 rounded-lg p-6">
          <h2 className="text-xl font-bold text-neutral-900 mb-2">How we build these answers</h2>
          <p className="text-neutral-700 leading-relaxed">
            Each guide on BestTimeGuide includes a Sources &amp; Methodology section with last-reviewed date, original links, and an explanation of which parts are data-supported and which are editorial judgment. That distinction is also explained in our{' '}
            <Link href="/help/faq" className="text-primary-700 hover:underline">help FAQ</Link>.
          </p>
        </div>
      </main>
      <Footer variant="full" />
    </div>
  )
}
