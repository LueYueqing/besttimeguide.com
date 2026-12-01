/**
 * Restore Las Vegas 2026 article images by mapping broken 2026 filenames
 * to existing 2024 assets on R2, recompressing to WebP.
 */
require('dotenv').config({ path: '.env.local' })
require('dotenv').config()

const { PrismaClient } = require('@prisma/client')
const sharp = require('sharp')
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')

const prisma = new PrismaClient()
const CDN = (process.env.CDN_BASE_URL || process.env.CLOUDFLARE_R2_PUBLIC_URL || 'https://cdn.besttimeguide.com').replace(/\/$/, '')

const MAP = [
  {
    broken: 'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-1-aerial-view-of-the-las-vegas-s.jpg',
    source: 'https://cdn.besttimeguide.com/article/2025-12-27/best-time-to-visit-las-vegas-2024-1-aerial-view-of-the-las-vegas-s.jpg',
    alt: 'Aerial view of the Las Vegas Strip',
  },
  {
    broken: 'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-2-people-enjoying-a-luxurious-po.jpg',
    source: 'https://cdn.besttimeguide.com/article/2025-12-27/best-time-to-visit-las-vegas-2024-2-people-enjoying-a-luxurious-po.jpg',
    alt: 'People enjoying a luxurious pool',
  },
  {
    broken: 'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-3-the-las-vegas-strip-decorated-.jpg',
    source: 'https://cdn.besttimeguide.com/article/2025-12-27/best-time-to-visit-las-vegas-2024-3-the-las-vegas-strip-decorated-.jpg',
    alt: 'The Las Vegas Strip decorated',
  },
  {
    broken: 'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-4-visitors-walking-the-las-vegas.jpg',
    source: 'https://cdn.besttimeguide.com/article/2025-12-27/best-time-to-visit-las-vegas-2024-4-visitors-walking-the-las-vegas.jpg',
    alt: 'Visitors walking the Las Vegas Strip',
  },
]

function getR2() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'besttimeguide'
  return {
    client: new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    }),
    bucketName,
  }
}

async function main() {
  const { client, bucketName } = getR2()
  const article = await prisma.article.findUnique({
    where: { slug: 'best-time-to-visit-las-vegas-2026' },
    select: { id: true, content: true },
  })
  if (!article) throw new Error('article not found')

  let content = article.content || ''
  const restored = []

  for (const item of MAP) {
    const res = await fetch(item.source)
    if (!res.ok) {
      console.log('source missing', item.source, res.status)
      continue
    }
    const buf = Buffer.from(await res.arrayBuffer())
    const webp = await sharp(buf)
      .resize(1200, 900, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toBuffer()

    const fileName = item.broken.split('/').pop().replace(/\.jpg$/i, '.webp').replace('2026-12-27/', '')
    // Use correct date folder matching source assets
    const key = `article/2025-12-27/${fileName.replace('las-vegas-2026', 'las-vegas-2026')}`
    // Keep 2026 in filename for SEO/slug consistency, store under 2025-12-27
    const finalKey = `article/2025-12-27/${fileName}`
    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: finalKey,
        Body: webp,
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=31536000',
      })
    )
    const newUrl = `${CDN}/${finalKey}`
    console.log(`uploaded ${item.source.split('/').pop()} -> ${newUrl} (${(webp.length / 1024).toFixed(1)} KB)`)

    const md = `![${item.alt}](${newUrl})`
    // If broken URL still present, replace; else append near end of content if missing
    if (content.includes(item.broken)) {
      content = content.split(item.broken).join(newUrl)
    } else if (!content.includes(newUrl) && !content.includes(item.source)) {
      restored.push(md)
    } else if (content.includes(item.source)) {
      content = content.split(item.source).join(newUrl)
    }

    await prisma.articleImage.updateMany({
      where: { r2Url: item.broken },
      data: {
        r2Url: newUrl,
        r2Path: finalKey,
        name: finalKey.split('/').pop(),
        size: webp.length,
      },
    })
  }

  if (restored.length) {
    // Insert restored images after the first heading/paragraph block
    const block = '\n\n' + restored.join('\n\n') + '\n\n'
    // Prefer inserting after cover section / first H2
    const h2 = content.indexOf('\n## ')
    if (h2 > 0) {
      content = content.slice(0, h2) + block + content.slice(h2)
    } else {
      content = content + block
    }
    console.log(`appended ${restored.length} restored markdown images`)
  }

  await prisma.article.update({
    where: { id: article.id },
    data: { content },
  })
  console.log('article updated')

  // verify
  const again = await prisma.article.findUnique({
    where: { id: article.id },
    select: { content: true },
  })
  const urls = [...(again.content || '').matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1])
  console.log('final images:')
  for (const u of urls) {
    const r = await fetch(u, { method: 'HEAD' })
    console.log(r.status, u)
  }

  await prisma.$disconnect()
}

main().catch(async (e) => {
  console.error(e)
  await prisma.$disconnect()
  process.exit(1)
})
