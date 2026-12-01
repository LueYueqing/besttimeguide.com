async function main() {
  const revalidates = [
    'https://besttimeguide.com/api/revalidate?tag=article-best-time-to-visit-las-vegas-2026',
    'https://besttimeguide.com/api/revalidate?path=/best-time-to-visit-las-vegas-2026',
    'https://besttimeguide.com/api/revalidate?tag=article-best-time-to-visit-hawaii',
    'https://besttimeguide.com/api/revalidate?path=/best-time-to-visit-hawaii',
  ]
  for (const u of revalidates) {
    const r = await fetch(u, { method: 'POST' })
    console.log('revalidate', r.status, await r.text())
  }

  const page = await fetch('https://besttimeguide.com/best-time-to-visit-las-vegas-2026', {
    headers: { 'Cache-Control': 'no-cache' },
  })
  const html = await page.text()
  const imgs = [...html.matchAll(/https:\/\/cdn\.besttimeguide\.com\/article\/[^"'\\\s>]+/g)].map((m) => m[0])
  console.log('page', page.status)
  console.log('unique images:')
  for (const u of [...new Set(imgs)]) {
    const h = await fetch(u, { method: 'HEAD' })
    console.log(h.status, h.headers.get('content-length'), u)
  }

  const checks = [
    'https://cdn.besttimeguide.com/article/2026-12-27/best-time-to-visit-las-vegas-2026-1-aerial-view-of-the-las-vegas-s.jpg',
    'https://cdn.besttimeguide.com/article/2025-12-26/a-single-hiker-on-a-reddish-dirt-trail-in-haleakal.webp',
    'https://cdn.besttimeguide.com/article/2025-12-26/a-single-hiker-on-a-reddish-dirt-trail-in-haleakal.png',
  ]
  console.log('spot checks:')
  for (const u of checks) {
    const h = await fetch(u, { method: 'HEAD' })
    console.log(h.status, h.headers.get('content-type'), h.headers.get('content-length'), u)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
