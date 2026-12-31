const BODY = `# BestTimeGuide

> BestTimeGuide covers the best time to travel, post on social media, take supplements, buy products, and handle everyday routines, with sources and methodology on every guide.

BestTimeGuide publishes timing guides for travel, social media, health, shopping, and everyday decisions.

## Guides

- [Home](https://besttimeguide.com/): Timing guides across travel, social media, health, and shopping
- [Trending](https://besttimeguide.com/trending): Guides people are reading now
- [Travel](https://besttimeguide.com/category/travel): Best time to visit destinations
- [Social Media](https://besttimeguide.com/category/social-media): Best time to post
- [Health](https://besttimeguide.com/category/health): Supplement and health timing guides
- [Shopping](https://besttimeguide.com/category/shopping): Best time to buy products
- [Lifestyle](https://besttimeguide.com/category/lifestyle): Everyday timing guides
- [Best Time to Visit Japan](https://besttimeguide.com/best-time-to-visit-japan): When to go to Japan
- [Best Time to Post on Instagram](https://besttimeguide.com/best-time-to-post-on-instagram): When to publish on Instagram
- [Best Time to Post on TikTok](https://besttimeguide.com/best-time-to-post-on-tiktok): When to publish on TikTok
- [Common Questions](https://besttimeguide.com/common-questions): Direct answers to the most frequent timing questions
- [About](https://besttimeguide.com/about): What BestTimeGuide covers
- [Help](https://besttimeguide.com/help): How to use the guides

## Optional

- [Sitemap](https://besttimeguide.com/sitemap.xml): All published guide URLs
`

export const dynamic = 'force-static'

export function GET() {
  return new Response(BODY, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
