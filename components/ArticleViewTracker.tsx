'use client'

import { useEffect } from 'react'

export default function ArticleViewTracker({ slug }: { slug: string }) {
    useEffect(() => {
        // 简单的去重逻辑：本次会话内不重复计次
        const viewedKey = `viewed_${slug}`
        if (typeof window !== 'undefined' && sessionStorage.getItem(viewedKey)) {
            return
        }

        const incrementView = async () => {
            try {
                const response = await fetch(`/api/articles/${slug}/view`, {
                    method: 'POST',
                })
                const data = await response.json()
                sessionStorage.setItem(viewedKey, 'true')
                if (data?.success && typeof data.views === 'number') {
                    window.dispatchEvent(new CustomEvent('article-view-counted', {
                        detail: { slug, views: data.views },
                    }))
                }
            } catch (error) {
                console.error('Failed to track view:', error)
            }
        }

        // 延迟 2 秒后才计入浏览，排除误点
        const timer = setTimeout(incrementView, 2000)

        return () => clearTimeout(timer)
    }, [slug])

    return null
}
