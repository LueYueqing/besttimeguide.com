const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const article = await prisma.article.findUnique({
    where: { slug: 'best-time-to-visit-las-vegas-2026' },
    select: { id: true, slug: true, title: true, coverImage: true, content: true, published: true },
  })
  if (!article) {
    console.log('Article not found')
    await prisma.$disconnect()
    return
  }
  console.log('id:', article.id, 'published:', article.published)
  console.log('cover:', article.coverImage)

  const mdImages = [...(article.content || '').matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1])
  const htmlImages = [...(article.content || '').matchAll(/src=["']([^"']+)["']/g)].map((m) => m[1])
  const urls = [...new Set([...mdImages, ...htmlImages])]
  console.log('image count:', urls.length)
  for (const url of urls) {
    console.log('-', url)
  }

  // Also search any article referencing the broken path
  const broken = await prisma.article.findMany({
    where: { content: { contains: '2026-12-27/best-time-to-visit-las-vegas' } },
    select: { id: true, slug: true },
  })
  console.log('articles with 2026-12-27 vegas path:', broken)

  await prisma.$disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
