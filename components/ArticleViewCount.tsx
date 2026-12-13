'use client'

import { useEffect, useState } from 'react'

export default function ArticleViewCount({
  slug,
  initialCount,
  variant = 'inline',
}: {
  slug: string
  initialCount: number
  variant?: 'inline' | 'row'
}) {
  const [count, setCount] = useState(initialCount)

  useEffect(() => {
    const onCount = (event: Event) => {
      const detail = (event as CustomEvent<{ slug?: string; views?: number }>).detail
      if (detail?.slug === slug && typeof detail.views === 'number') {
        setCount(detail.views)
      }
    }
    window.addEventListener('article-view-counted', onCount)
    return () => window.removeEventListener('article-view-counted', onCount)
  }, [slug])

  const formatted = count.toLocaleString('en-US')

  if (variant === 'row') {
    return (
      <div className="flex justify-between">
        <span className="text-neutral-600">Views</span>
        <span className="font-medium text-neutral-900">{formatted}</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      </svg>
      <span>{formatted} {count === 1 ? 'view' : 'views'}</span>
    </div>
  )
}
