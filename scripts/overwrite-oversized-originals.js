/**
 * Overwrite the exact oversized keys Ahrefs flagged with compressed WebP bytes
 * so those absolute URLs become small even if still discovered.
 */
require('dotenv').config({ path: '.env.local' })
require('dotenv').config()

const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3')

const pairs = [
  [
    'article/2025-12-26/a-single-hiker-on-a-reddish-dirt-trail-in-haleakal.webp',
    'article/2025-12-26/a-single-hiker-on-a-reddish-dirt-trail-in-haleakal.png',
  ],
  [
    'article/2025-12-26/a-path-between-a-green-lawn-and-the-beach-at-waile.webp',
    'article/2025-12-26/a-path-between-a-green-lawn-and-the-beach-at-waile.png',
  ],
  [
    'article/2025-12-26/two-men-holding-hands-while-floating-on-red-and-wh.webp',
    'article/2025-12-26/two-men-holding-hands-while-floating-on-red-and-wh.png',
  ],
  [
    'article/2025-12-26/adults-and-children-carrying-surfboards-and-boogie.webp',
    'article/2025-12-26/adults-and-children-carrying-surfboards-and-boogie.png',
  ],
  [
    'article/2025-12-26/a-surfer-at-the-banzai-pipeline-on-the-north-shore.webp',
    'article/2025-12-26/a-surfer-at-the-banzai-pipeline-on-the-north-shore.png',
  ],
  [
    'article/2025-12-27/best-time-to-visit-shenandoah-national-park-for-fall-colors-3-hikers-on-a-trail-.webp',
    'article/2025-12-27/best-time-to-visit-shenandoah-national-park-for-fall-colors-3-hikers-on-a-trail-.jpg',
  ],
  [
    'article/2025-12-27/best-time-to-visit-moscow-1-aerial-view-of-moscows-red-squ.webp',
    'article/2025-12-27/best-time-to-visit-moscow-1-aerial-view-of-moscows-red-squ.jpg',
  ],
  [
    'article/2025-12-27/best-time-to-visit-natchez-trace-parkway-3-historic-mount-locust-stand-on.webp',
    'article/2025-12-27/best-time-to-visit-natchez-trace-parkway-3-historic-mount-locust-stand-on.jpg',
  ],
  [
    'article/2025-12-27/best-time-to-visit-portugal-1-image-may-contain-sir-john-ten.webp',
    'article/2025-12-27/best-time-to-visit-portugal-1-image-may-contain-sir-john-ten.jpg',
  ],
  [
    'article/2025-12-26/facebook-logo-with-coins-falling-behind-best-time-.webp',
    'article/2025-12-26/facebook-logo-with-coins-falling-behind-best-time-.png',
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
    let attempt = 0
    while (attempt < 4) {
      attempt++
      try {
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
        console.log(`overwrite ${dest} with ${buf.length} bytes from ${src}`)
        await new Promise((r) => setTimeout(r, 400))
        break
      } catch (e) {
        console.log(`retry ${attempt} for ${dest}: ${e.message}`)
        if (attempt >= 4) throw e
        await new Promise((r) => setTimeout(r, 1500 * attempt))
      }
    }
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
