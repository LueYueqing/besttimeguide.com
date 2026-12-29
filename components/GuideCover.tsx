'use client'

import { useEffect, useRef, useState } from 'react'

const THEMES: Record<string, { label: string; background: string; icon: string; paths: string[] }> = {
  travel: {
    label: 'Travel',
    background: 'from-sky-100 to-teal-200',
    icon: 'text-sky-800',
    paths: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M3 12h18', 'M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z'],
  },
  'social-media': {
    label: 'Social Media',
    background: 'from-violet-100 to-fuchsia-200',
    icon: 'text-violet-800',
    paths: ['M8 10h.01M12 10h.01M16 10h.01', 'M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z'],
  },
  health: {
    label: 'Health',
    background: 'from-rose-100 to-orange-200',
    icon: 'text-rose-800',
    paths: ['M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z'],
  },
  shopping: {
    label: 'Shopping',
    background: 'from-amber-100 to-yellow-200',
    icon: 'text-amber-800',
    paths: ['M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z'],
  },
  lifestyle: {
    label: 'Lifestyle',
    background: 'from-lime-100 to-emerald-200',
    icon: 'text-emerald-800',
    paths: ['M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z'],
  },
}

const DEFAULT_THEME = {
  label: 'Timing Guide',
  background: 'from-slate-100 to-slate-200',
  icon: 'text-slate-700',
  paths: ['M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'],
}

interface GuideCoverProps {
  src?: string | null
  title: string
  category: string
}

export default function GuideCover({ src, title, category }: GuideCoverProps) {
  const [failed, setFailed] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)

  // The image may have failed before hydration attached onError.
  useEffect(() => {
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth === 0) setFailed(true)
  }, [src])

  if (src && !failed) {
    return (
      <img
        ref={imgRef}
        src={src}
        alt={title}
        width={750}
        height={500}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    )
  }

  const theme = THEMES[category.toLowerCase().trim().replace(/\s+/g, '-')] || DEFAULT_THEME
  return (
    <div
      role="img"
      aria-label={title}
      className={`w-full h-full min-h-[9rem] flex flex-col items-center justify-center gap-3 bg-gradient-to-br ${theme.background} ${theme.icon}`}
    >
      <span className="flex items-center justify-center w-20 h-20 rounded-full bg-white/70 shadow-sm">
        <svg className="w-10 h-10" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
          {theme.paths.map((d) => (
            <path key={d} strokeLinecap="round" strokeLinejoin="round" d={d} />
          ))}
        </svg>
      </span>
      <span className="text-sm font-semibold tracking-wide">{theme.label}</span>
    </div>
  )
}
