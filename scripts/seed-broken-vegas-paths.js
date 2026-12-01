/**
 * Put working WebP bytes at the exact broken Ahrefs URLs (2026-12-27/*.jpg keys)
 * so residual crawls stop seeing 404s. Content-Type is image/webp even if key ends in .jpg.
 */
require('dotenv').config({ path: '.env.local' })
require('dotenv').config()

const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3')

const pairs = [
  [
    'article/2025-12-27/best-time-to-visit-las-vegas-2026-1-aerial-view-of-the-las-vegas-s.webp',
    'article/2026-12-27/best-time-to-visit-las-vegas-2026-1-aerial-view-of-the-las-vegas-s.jpg',
  ],
  [
    'article/2025-12-27/best-time-to-visit-las-vegas-2026-2-people-enjoying-a-luxurious-po.webp',
    'article/2026-12-27/best-time-to-visit-las-vegas-2026-2-people-enjoying-a-luxurious-po.jpg',
  ],
  [
    'article/2025-12-27/best-time-to-visit-las-vegas-2026-3-the-las-vegas-strip-decorated-.webp',
    'article/2026-12-27/best-time-to-visit-las-vegas-2026-3-the-las-vegas-strip-decorated-.jpg',
  ],
  [
    'article/2025-12-27/best-time-to-visit-las-vegas-2026-4-visitors-walking-the-las-vegas.webp',
    'article/2026-12-27/best-time-to-visit-las-vegas-2026-4-visitors-walking-the-las-vegas.jpg',
  ],
]

async function streamToBuffer(stream) {
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

async function main() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
    },
  })
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'besttimeguide'

  for (const [src, dest] of pairs) {
    const got = await client.send(new GetObjectCommand({ Bucket: bucketName, Key: src }))
    const buf = await streamToBuffer(got.Body)
    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: dest,
        Body: buf,
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=3600',
      })
    )
    console.log('seeded', dest)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
