/**
 * Fix Ahrefs image errors:
 * 1) Las Vegas broken CDN paths (2026-12-27 → find working path / re-upload)
 * 2) Oversized images → compress to WebP, overwrite or replace URLs in content
 *
 * Usage: node scripts/fix-ahrefs-images.js
 */
require('dotenv').config({ path: '.env.local' })
require('dotenv').config()

const { PrismaClient } = require('@prisma/client')
const sharp = require('sharp')
const { S3Client, PutObjectCommand, HeadObjectCommand, ListObjectsV2Command } = require('@aws-sdk/client-s3')

const prisma = new PrismaClient()

const CDN = (process.env.CDN_BASE_URL || process.env.CLOUDFLARE_R2_PUBLIC_URL || 'https://cdn.besttimeguide.com').replace(/\/$/, '')
const MAX_WIDTH = 1200
const MAX_HEIGHT = 900
const WEBP_QUALITY = 80
const LARGE_THRESHOLD = 500 * 1024 // Ahrefs typically flags ~100KB+; we compress anything >500KB listed

const OVERSIZED = [
  'https://cdn.besttimeguide.com/article/2025-12-26/a-single-hiker-on-a-reddish-dirt-trail-in-haleakal.png',
  'https://cdn.besttimeguide.com/article/2025-12-26/a-path-between-a-green-lawn-and-the-beach-at-waile.png',
  'https://cdn.besttimeguide.com/article/2025-12-26/two-men-holding-hands-while-floating-on-red-and-wh.png',
  'https://cdn.besttimeguide.com/article/2025-12-26/adults-and-children-carrying-surfboards-and-boogie.png',
  'https://cdn.besttimeguide.com/article/2025-12-26/a-surfer-at-the-banzai-pipeline-on-the-north-shore.png',
  'https://cdn.besttimeguide.com/article/2025-12-27/best-time-to-visit-shenandoah-national-park-for-fall-colors-3-hikers-on-a-trail-.jpg',
  'https://cdn.besttimeguide.com/article/2025-12-27/best-time-to-visit-moscow-1-aerial-view-of-moscows-red-squ.jpg',
  'https://cdn.besttimeguide.com/article/2025-12-27/best-time-to-visit-natchez-trace-parkway-3-historic-mount-locust-stand-on.jpg',
  'https://cdn.besttimeguide.com/article/2025-12-27/best-time-to-visit-portugal-1-image-may-contain-sir-john-ten.jpg',
  'https://cdn.besttimeguide.com/article/2025-12-26/facebook-logo-with-coins-falling-behind-best-time-.png',
]

const BROKEN_VEGAS = [
  'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-1-aerial-view-of-the-las-vegas-s.jpg',
  'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-2-people-enjoying-a-luxurious-po.jpg',
  'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-3-the-las-vegas-strip-decorated-.jpg',
  'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-4-visitors-walking-the-las-vegas.jpg',
]

function getR2() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'besttimeguide'
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('R2 credentials missing')
  }
  return {
    client: new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    }),
    bucketName,
  }
}

function urlToKey(url) {
  const u = new URL(url)
  return u.pathname.replace(/^\//, '')
}

async function headOk(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' })
    return res.ok
  } catch {
    return false
  }
}

async function download(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 BestTimeGuideImageFix/1.0' },
  })
  if (!res.ok) throw new Error(`download ${url} -> ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

async function upload(client, bucketName, key, buffer, contentType, isReplacement) {
  await client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: isReplacement ? 'public, max-age=3600' : 'public, max-age=31536000',
    })
  )
  return `${CDN}/${key}`
}

async function compressToWebp(buffer) {
  const meta = await sharp(buffer).metadata()
  let pipeline = sharp(buffer)
  if ((meta.width && meta.width > MAX_WIDTH) || (meta.height && meta.height > MAX_HEIGHT)) {
    pipeline = pipeline.resize(MAX_WIDTH, MAX_HEIGHT, { fit: 'inside', withoutEnlargement: true })
  }
  const out = await pipeline.webp({ quality: WEBP_QUALITY, effort: 4 }).toBuffer()
  const outMeta = await sharp(out).metadata()
  return {
    buffer: out,
    width: outMeta.width,
    height: outMeta.height,
    size: out.length,
    from: { width: meta.width, height: meta.height, size: buffer.length, format: meta.format },
  }
}

async function findVegasAlternatives(client, bucketName) {
  const prefixes = [
    'article/2025-12-27/',
    'article/2025-12-26/',
    'article/2026-12-27/',
    'article/2024-12-27/',
  ]
  const matches = []
  for (const prefix of prefixes) {
    let token
    do {
      const res = await client.send(
        new ListObjectsV2Command({
          Bucket: bucketName,
          Prefix: prefix,
          ContinuationToken: token,
          MaxKeys: 1000,
        })
      )
      for (const obj of res.Contents || []) {
        if (obj.Key && obj.Key.includes('las-vegas')) {
          matches.push({ key: obj.Key, size: obj.Size })
        }
      }
      token = res.IsTruncated ? res.NextContinuationToken : undefined
    } while (token)
  }
  return matches
}

async function replaceInArticles(oldUrl, newUrl) {
  const articles = await prisma.article.findMany({
    where: {
      OR: [{ content: { contains: oldUrl } }, { coverImage: oldUrl }],
    },
    select: { id: true, slug: true, content: true, coverImage: true },
  })
  for (const a of articles) {
    const data = {}
    if (a.content && a.content.includes(oldUrl)) data.content = a.content.split(oldUrl).join(newUrl)
    if (a.coverImage === oldUrl) data.coverImage = newUrl
    if (Object.keys(data).length) {
      await prisma.article.update({ where: { id: a.id }, data })
      console.log(`  updated article ${a.slug}`)
    }
  }

  const images = await prisma.articleImage.findMany({
    where: { OR: [{ r2Url: oldUrl }, { sourceUrl: oldUrl }] },
  })
  for (const img of images) {
    await prisma.articleImage.update({
      where: { id: img.id },
      data: {
        r2Url: newUrl,
        r2Path: urlToKey(newUrl),
        name: urlToKey(newUrl).split('/').pop(),
      },
    })
    console.log(`  updated articleImage id=${img.id}`)
  }
}

async function fixVegas(client, bucketName) {
  console.log('\n=== Fix Las Vegas broken images ===')
  const existing = await findVegasAlternatives(client, bucketName)
  console.log('R2 objects matching las-vegas-2026:', existing.length)
  existing.slice(0, 20).forEach((m) => console.log(' ', m.key, m.size))

  const article = await prisma.article.findUnique({
    where: { slug: 'best-time-to-visit-las-vegas-2026' },
    select: { id: true, content: true, coverImage: true },
  })
  if (!article) {
    console.log('Vegas article missing')
    return
  }

  let content = article.content || ''
  const replacements = []

  for (const brokenUrl of BROKEN_VEGAS) {
    const fileName = brokenUrl.split('/').pop()
    // Content used 2026 path/filename; assets were uploaded as 2024 under 2025-12-27
    const fileName2024 = fileName.replace('las-vegas-2026', 'las-vegas-2024')
    const candidates = [
      `${CDN}/article/2025-12-27/${fileName2024}`,
      brokenUrl.replace('/2026-12-27/', '/2025-12-27/').replace('las-vegas-2026', 'las-vegas-2024'),
      brokenUrl.replace('/2026-12-27/', '/2025-12-27/'),
      brokenUrl.replace('/2026-12-27/', '/2025-12-26/'),
      ...existing
        .filter(
          (e) =>
            e.key.endsWith(fileName) ||
            e.key.endsWith(fileName2024) ||
            e.key.includes(fileName.replace(/\.[^.]+$/, '').replace('las-vegas-2026', 'las-vegas-2024'))
        )
        .map((e) => `${CDN}/${e.key}`),
    ]

    let resolved = null
    for (const c of candidates) {
      if (await headOk(c)) {
        resolved = c
        break
      }
    }

    if (resolved) {
      console.log(`FOUND ${fileName} -> ${resolved}`)
      // still recompress into a clean path under today
      try {
        const buf = await download(resolved)
        const compressed = await compressToWebp(buf)
        const newKey = `article/2025-12-27/${fileName.replace(/\.(jpg|jpeg|png)$/i, '.webp')}`
        const newUrl = await upload(client, bucketName, newKey, compressed.buffer, 'image/webp', false)
        console.log(`  reuploaded ${compressed.from.size} -> ${compressed.size} bytes as ${newUrl}`)
        content = content.split(brokenUrl).join(newUrl)
        replacements.push([brokenUrl, newUrl])
      } catch (e) {
        console.log(`  reuse existing without reupload: ${e.message}`)
        content = content.split(brokenUrl).join(resolved)
        replacements.push([brokenUrl, resolved])
      }
    } else {
      console.log(`MISSING source for ${fileName} — remove markdown image from content`)
      // Remove markdown image lines that reference this URL
      content = content.replace(new RegExp(`!\\[[^\\]]*\\]\\(${brokenUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`, 'g'), '')
      replacements.push([brokenUrl, null])
    }
  }

  if (content !== article.content) {
    await prisma.article.update({
      where: { id: article.id },
      data: { content },
    })
    console.log('Vegas article content updated')
  }

  for (const [oldUrl, newUrl] of replacements) {
    if (!newUrl) continue
    const images = await prisma.articleImage.findMany({ where: { r2Url: oldUrl } })
    for (const img of images) {
      await prisma.articleImage.update({
        where: { id: img.id },
        data: { r2Url: newUrl, r2Path: urlToKey(newUrl), name: urlToKey(newUrl).split('/').pop() },
      })
    }
  }
}

async function fixOversized(client, bucketName) {
  console.log('\n=== Compress oversized images ===')
  for (const url of OVERSIZED) {
    console.log('\n', url)
    const ok = await headOk(url)
    if (!ok) {
      console.log('  SKIP (not found)')
      continue
    }
    try {
      const buf = await download(url)
      console.log(`  original: ${(buf.length / 1024 / 1024).toFixed(2)} MB`)
      if (buf.length < LARGE_THRESHOLD) {
        console.log('  already small enough')
        continue
      }
      const compressed = await compressToWebp(buf)
      console.log(
        `  compressed: ${(compressed.size / 1024).toFixed(1)} KB (${compressed.from.width}x${compressed.from.height} -> ${compressed.width}x${compressed.height})`
      )

      const oldKey = urlToKey(url)
      const newKey = oldKey.replace(/\.(png|jpg|jpeg|gif)$/i, '.webp')
      const newUrl = await upload(client, bucketName, newKey, compressed.buffer, 'image/webp', newKey === oldKey)

      // Also overwrite original key with webp bytes if extension differs? Prefer URL rewrite.
      if (newUrl !== url) {
        await replaceInArticles(url, newUrl)
        console.log(`  URL rewritten -> ${newUrl}`)
      } else {
        // same path: update size in articleImage if present
        await prisma.articleImage.updateMany({
          where: { r2Url: url },
          data: { size: compressed.size, width: compressed.width, height: compressed.height },
        })
        console.log('  overwritten in place')
      }

      // If extension changed, also put a tiny redirect-like copy? Not needed if content rewritten.
    } catch (e) {
      console.error('  FAILED', e.message)
    }
  }
}

async function main() {
  const { client, bucketName } = getR2()
  console.log('CDN:', CDN, 'bucket:', bucketName)
  await fixVegas(client, bucketName)
  await fixOversized(client, bucketName)
  await prisma.$disconnect()
  console.log('\nDone.')
}

main().catch(async (e) => {
  console.error(e)
  await prisma.$disconnect()
  process.exit(1)
})
