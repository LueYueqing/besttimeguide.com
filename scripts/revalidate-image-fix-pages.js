const slugs = [
  'best-time-to-visit-las-vegas-2026',
  'best-time-to-visit-hawaii',
  'best-time-to-visit-shenandoah-national-park-for-fall-colors',
  'best-time-to-visit-moscow',
  'best-time-to-visit-natchez-trace-parkway',
  'best-time-to-visit-portugal',
  'best-time-to-post-on-facebook',
]

async function main() {
  for (const slug of slugs) {
    for (const q of [`tag=article-${slug}`, `path=/${slug}`]) {
      const u = `https://besttimeguide.com/api/revalidate?${q}`
      const r = await fetch(u, { method: 'POST' })
      console.log(r.status, q, await r.text())
    }
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
