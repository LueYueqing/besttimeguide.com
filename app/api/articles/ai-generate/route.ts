import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import OpenAI from 'openai'
import { uploadBufferToR2, uploadImageToR2 } from '@/lib/r2'
import sharp from 'sharp'
import { generateAutoTimeTags } from '@/lib/auto-time-tags'
import { hasImageGuard, searchCategoryImage } from '@/lib/guide-covers'

// Vercel 运行时间设置：设置为 60 秒（Hobby 版最大值）
export const maxDuration = 60

// WebP 转换配置
const ENABLE_WEBP_CONVERSION = process.env.ENABLE_WEBP_CONVERSION !== 'false'
const WEBP_QUALITY = parseInt(process.env.WEBP_QUALITY || '80', 10)

// 初始化 AI 客户端（支持 DeepSeek 和 OpenAI）
const getAIClient = () => {
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || ''
  const baseURL = process.env.DEEPSEEK_API_KEY
    ? 'https://api.deepseek.com'
    : undefined

  return new OpenAI({
    apiKey,
    baseURL,
  })
}

const aiClient = getAIClient()

// 检查是否为管理员
async function checkAdmin() {
  const session = await auth()
  if (!session?.user?.id) return null
  const userId = typeof session.user.id === 'string' ? parseInt(session.user.id, 10) : session.user.id
  if (isNaN(userId)) return null
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true },
  })
  return user?.isAdmin ? userId : null
}

const AI_GENERATE_PROMPT = `You are a professional content writer and SEO expert.
Generate a comprehensive, high-quality article based on the following title and category.

## Article Information
- Title: {title}
- Category: {categoryName}
- Target Audience: English-speaking users in the United States

## Requirements

### Content Quality
1. Write in fluent, natural American English
2. Follow Google's E-E-A-T principles (Experience, Expertise, Authoritativeness, Trustworthiness)
3. Provide practical, actionable information
4. Use clear, engaging writing style

### SEO Optimization
1. The H1 heading must naturally include the main keyword from the title
2. Answer the core question within the first 120 words
3. Use clear H2/H3 structure to cover subtopics
4. Naturally incorporate related keywords and synonyms
5. Ensure content is comprehensive and valuable

### Structure Requirements
1. Start with an engaging introduction (2-3 paragraphs)
2. Use H2 headings for main sections
3. Use H3 headings for subsections
4. Include practical tips, examples, or recommendations
5. End with a concise conclusion

### Image Requirements
1. **Critically Important**: Insert image placeholders in the following format:
   ![Alt Text describing the image](IMAGE_PLACEHOLDER_n(search keywords))
   where 'n' is the image index (starting from 1) and 'keywords' are specific search terms for Pixabay/Pexels.
2. Insert 3-5 images throughout the article at relevant positions.
3. Keywords in placeholders should be descriptive and related to the specific section (e.g., "tokyo street at night", "traditional japanese breakfast").

## Structure
- Introduction (Engaging opening)
- Section 1 (Core information)
- Section 2 (Deep dive or practical tips)
- Section 3 (Additional context or related advice)
- FAQ (3-5 common questions)
- Conclusion

Respond only with the Markdown content of the article.`

// 从 Pixabay 搜索 (第一顺位)
async function searchImageFromPixabay(keywords: string): Promise<string | null> {
  const apiKey = process.env.PIXABAY_API_KEY
  if (!apiKey) {
    console.warn('[图片搜索] 跳过 Pixabay: 未设置 PIXABAY_API_KEY')
    return null
  }
  try {
    const url = `https://pixabay.com/api/?key=${apiKey}&q=${encodeURIComponent(keywords)}&image_type=photo&orientation=horizontal&safesearch=true&per_page=3`
    // console.log(`[Pixabay 请求] URL: ${url}`)
    const response = await fetch(url)
    if (!response.ok) {
      console.warn(`[Pixabay 错误] 状态码: ${response.status}`)
      return null
    }
    const data = await response.json()
    // 改用 webformatURL (max 640px)，显著减小原始下载大小
    return data.hits?.[0]?.webformatURL || null
  } catch (error) {
    console.error('[Pixabay 搜索异常]:', error)
  }
  return null
}

// 从 Pexels 搜索
async function searchImageFromPexels(keywords: string): Promise<string | null> {
  const apiKey = process.env.PEXELS_API_KEY
  if (!apiKey) {
    console.warn('[图片搜索] 跳过 Pexels: 未设置 PEXELS_API_KEY')
    return null
  }
  try {
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(keywords)}&per_page=1&orientation=landscape`
    // console.log(`[Pexels 请求] URL: ${url}`)
    const response = await fetch(url, { headers: { 'Authorization': apiKey } })
    if (!response.ok) {
      console.warn(`[Pexels 错误] 状态码: ${response.status}`)
      return null
    }
    const data = await response.json()
    return data.photos?.[0]?.src?.large || null
  } catch (error) {
    console.error('[Pexels 搜索异常]:', error)
  }
  return null
}

// 从 Unsplash 搜索
async function searchImageFromUnsplash(keywords: string): Promise<string | null> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY
  if (!accessKey) {
    console.warn('[图片搜索] 跳过 Unsplash: 未设置 UNSPLASH_ACCESS_KEY')
    return null
  }
  try {
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(keywords)}&page=1&per_page=1&orientation=landscape`
    // console.log(`[Unsplash 请求] URL: ${url}`)
    const response = await fetch(url, { headers: { 'Authorization': `Client-ID ${accessKey}` } })
    if (!response.ok) {
      console.warn(`[Unsplash 错误] 状态码: ${response.status}`)
      return null
    }
    const data = await response.json()
    const rawUrl = data.results?.[0]?.urls?.regular || null
    return rawUrl ? `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}w=800&q=80` : null
  } catch (error) {
    console.error('[Unsplash 搜索异常]:', error)
  }
  return null
}

async function getNextPublishedAt(): Promise<Date> {
  const latestArticle = await prisma.article.findFirst({
    where: {
      published: true,
      publishedAt: { not: null }
    },
    orderBy: {
      publishedAt: 'desc'
    },
    select: {
      publishedAt: true
    }
  })

  const now = new Date()
  let baseTime = now

  if (latestArticle && latestArticle.publishedAt) {
    baseTime = new Date(latestArticle.publishedAt)
  }

  // 递增1小时。如果要确保始终在未来，可以取 baseTime 和 now 的最大值
  const nextTime = new Date(Math.max(baseTime.getTime(), now.getTime()) + 60 * 60 * 1000)
  return nextTime
}

function refineKeywords(keywords: string): string {
  const stopWords = /\b(best time to|visit|how to|guide|updated|everything|tips|things to do in|travel|the|a|an)\b/gi;
  return keywords
    .replace(/!\[([^\]]*)\]/g, '$1')
    .replace(/[#*`_]/g, '')
    .replace(/[.,!?;:]/g, ' ')
    .replace(stopWords, '')
    .replace(/\s+/g, ' ')
    .trim()
}

async function searchImage(keywords: string, altText: string, articleTitle: string, category = '', index = 0): Promise<string | null> {
  const cleanKeywords = refineKeywords(keywords)
  if (hasImageGuard(category, articleTitle)) {
    return searchCategoryImage(cleanKeywords, articleTitle, category, index)
  }
  const isGenericAlt = /^image\s?\d+$/i.test(altText.trim())
  const cleanAlt = isGenericAlt ? '' : refineKeywords(altText)
  const titleWords = refineKeywords(articleTitle).split(' ').slice(0, 4).join(' ')

  const searchSequences = [
    cleanKeywords,
    cleanAlt,
    `${cleanKeywords} ${titleWords}`.trim(),
    titleWords
  ]

  for (const query of searchSequences) {
    const trimmed = query.trim()
    if (!trimmed || trimmed.length < 3) continue
    // console.log(`[图片搜索] 尝试关键词: "${trimmed}"`)

    // 按顺序尝试: Pixabay -> Pexels -> Unsplash
    const pixUrl = await searchImageFromPixabay(trimmed)
    if (pixUrl) return pixUrl
    const pexUrl = await searchImageFromPexels(trimmed)
    if (pexUrl) return pexUrl
    const unsUrl = await searchImageFromUnsplash(trimmed)
    if (unsUrl) return unsUrl
  }
  return null
}

function calculateReadingTime(content: string): number {
  const wordsPerMinute = 200
  const words = content.split(/\s+/).length
  return Math.ceil(words / wordsPerMinute)
}

export async function POST(request: NextRequest) {
  try {
    const adminId = await checkAdmin()
    if (!adminId) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const { articleId, customPrompt } = await request.json()
    if (!articleId) return NextResponse.json({ success: false, error: 'articleId required' }, { status: 400 })

    const article = await prisma.article.findUnique({
      where: { id: articleId },
      include: { category: true },
    })
    if (!article) return NextResponse.json({ success: false, error: 'Article not found' }, { status: 404 })

    await prisma.article.update({
      where: { id: articleId },
      data: { aiRewriteStatus: 'processing', aiRewriteAt: new Date() },
    })

    try {
      const hasContent = (article.content && article.content.length > 50)
      const hasPlaceholders = (article.content && article.content.includes('IMAGE_PLACEHOLDER_'))
      const model = process.env.DEEPSEEK_API_KEY ? 'deepseek-chat' : 'gpt-4o-mini'

      // --- 阶段 1: 文本生成 ---
      if (!hasContent) {
        // console.log(`[AI 生成 - 阶段 1/2] 正在生成文本: ${article.title}`)
        const basePrompt = customPrompt || AI_GENERATE_PROMPT
        const prompt = basePrompt.replace('{title}', article.title).replace('{categoryName}', article.category.name)

        const completion = await aiClient.chat.completions.create({
          model,
          messages: [
            { role: 'system', content: prompt },
            { role: 'user', content: `Generate a comprehensive article about: ${article.title}` },
          ],
          temperature: 0.7,
        })

        const generatedContent = completion.choices[0]?.message?.content || ''
        if (!generatedContent) throw new Error('AI 生成内容为空')

        const updatedArticle = await prisma.article.update({
          where: { id: articleId },
          data: {
            content: generatedContent,
            aiRewriteStatus: 'pending', // 保持 pending，让后续步骤识别
            aiRewriteAt: new Date(),
          },
          include: { category: true },
        })

        return NextResponse.json({
          success: true,
          message: 'Text generation completed. Images will be processed shortly.',
          article: updatedArticle
        })
      }

      // --- 阶段 2: 图片补全 ---
      if (hasPlaceholders) {
        // console.log(`[AI 生成 - 阶段 2/2] 正在补全图片: ${article.title}`)

        let currentContent = article.content || ''
        const imagePlaceholderRegex = /!\[([^\]]*)\]\(IMAGE_PLACEHOLDER_(\d+)\(([^)]+)\)\)/g
        let match
        const placeholders: Array<{ index: number; altText: string; keywords: string; fullMatch: string }> = []

        while ((match = imagePlaceholderRegex.exec(currentContent)) !== null) {
          placeholders.push({
            altText: match[1],
            index: parseInt(match[2], 10),
            keywords: match[3],
            fullMatch: match[0]
          })
        }

        // console.log(`[内容解析] 发现图片占位孔数: ${placeholders.length}`)

        // 并行处理所有图片
        const imagePromises = placeholders.map(async (placeholder) => {
          try {
            const imageUrl = await searchImage(placeholder.keywords, placeholder.altText, article.title, article.category.name, Math.max(placeholder.index - 1, 0))
            if (imageUrl) {
              const result = await uploadImageToR2(imageUrl, placeholder.altText, placeholder.index - 1, article.slug)
              if (result) {
                const r2Url = typeof result === 'string' ? result : result.r2Url
                return {
                  success: true,
                  fullMatch: placeholder.fullMatch,
                  altText: placeholder.altText,
                  r2Url,
                  result: typeof result === 'string' ? null : result
                }
              }
            }
          } catch (err: any) {
            console.error(`[图片处理错误] 占位符 ${placeholder.index}:`, err.message)
          }
          return { success: false }
        })

        const imageResults = await Promise.all(imagePromises)
        let successImageCount = 0

        // 保存图片信息到数据库
        const imagesToSave: Array<{
          articleId: number
          slug: string
          name: string
          r2Path: string
          r2Url: string
          size: number
          width?: number
          height?: number
          altText?: string
          sourceUrl?: string
          order: number
        }> = []

        for (const res of imageResults) {
          if (res.success && res.fullMatch && res.r2Url) {
            currentContent = currentContent.replace(res.fullMatch, `![${res.altText}](${res.r2Url})`)
            successImageCount++

            // 如果有详细的图片信息，保存到数据库
            if (res.result) {
              imagesToSave.push({
                articleId: articleId,
                slug: placeholders.find(p => p.fullMatch === res.fullMatch)?.keywords || '',
                name: res.result.fileName,
                r2Path: res.result.r2Path,
                r2Url: res.result.r2Url,
                size: res.result.size,
                width: res.result.width,
                height: res.result.height,
                altText: res.altText,
                sourceUrl: res.result.sourceUrl,
                order: placeholders.findIndex(p => p.fullMatch === res.fullMatch) || 0
              })
            }
          }
        }

        // 批量保存图片信息
        if (imagesToSave.length > 0) {
          await prisma.articleImage.createMany({
            data: imagesToSave,
            skipDuplicates: true
          })
          // console.log(`[图片信息] 已保存 ${imagesToSave.length} 张图片信息到数据库`)
        }

        // 清理占位符
        if (placeholders.length > 0 && successImageCount === 0) {
          console.warn(`[图片补全] 无法匹配图片，清理占位符: ${article.title}`)
          currentContent = currentContent.replace(/!\[[^\]]*\]\(IMAGE_PLACEHOLDER_[^)]+\)\)/g, '')
        }

        const readingTime = calculateReadingTime(currentContent)
        let coverImageUrl = article.coverImage
        const firstImageMatch = currentContent.match(/!\[([^\]]*)\]\(([^)]+)\)/)

        if (firstImageMatch && firstImageMatch[2]) {
          try {
            const response = await fetch(firstImageMatch[2])
            if (response.ok) {
              const buffer = Buffer.from(await response.arrayBuffer())
              let sharpInstance = sharp(buffer).resize(375, 200, { fit: 'cover', position: 'center' })

              // 应用 WebP 转换（如果启用）
              let finalBuffer: Buffer
              let finalContentType = 'image/jpeg'
              let fileExtension = 'jpg'

              if (ENABLE_WEBP_CONVERSION) {
                try {
                  const metadata = await sharp(buffer).metadata()

                  if (metadata.format && metadata.format !== 'webp' && metadata.format !== 'svg') {
                    // console.log(`[AI 生成] Converting cover image from ${metadata.format} to WebP...`)

                    const webpBuffer = Buffer.from(await sharpInstance.webp({
                      quality: WEBP_QUALITY,
                      effort: 4
                    }).toBuffer())

                    finalBuffer = webpBuffer
                    finalContentType = 'image/webp'
                    fileExtension = 'webp'

                    const compressionRatio = ((buffer.length - webpBuffer.length) / buffer.length * 100).toFixed(1)
                    // console.log(`[AI 生成] Cover WebP conversion complete. Compression ratio: ${compressionRatio}%`)
                  } else {
                    finalBuffer = Buffer.from(await sharpInstance.jpeg({ quality: 85 }).toBuffer())
                  }
                } catch (processError) {
                  console.error('[AI 生成] WebP conversion failed, using JPEG:', processError)
                  finalBuffer = Buffer.from(await sharpInstance.jpeg({ quality: 85 }).toBuffer())
                }
              } else {
                finalBuffer = Buffer.from(await sharpInstance.jpeg({ quality: 85 }).toBuffer())
              }

              const uploadResult = await uploadBufferToR2(finalBuffer, `${article.slug}-cover.${fileExtension}`, finalContentType)
              coverImageUrl = uploadResult.r2Url
            }
          } catch (err) {
            console.error('[AI 生成] 封面图处理失败:', err)
          }
        }

        // 重新获取文章信息以生成时间标签
        const articleForTags = await prisma.article.findUnique({
          where: { id: articleId },
          include: { category: true },
        })

        // 自动生成时间标签
        const autoTags = generateAutoTimeTags(
          articleForTags?.title || '',
          currentContent,
          articleForTags?.category?.name || '',
          []
        )

        const finalArticle = await prisma.article.update({
          where: { id: articleId },
          data: {
            content: currentContent,
            coverImage: coverImageUrl,
            readingTime,
            aiRewriteStatus: 'completed',
            aiRewriteAt: new Date(),
            published: true,
            publishedAt: await getNextPublishedAt(),
            tags: JSON.stringify(autoTags),
          },
          include: { category: true },
        })

        return NextResponse.json({ success: true, article: finalArticle })
      }

      // 默认完成
      await prisma.article.update({
        where: { id: articleId },
        data: { aiRewriteStatus: 'completed' }
      })
      return NextResponse.json({ success: true, message: 'Article is already complete' })

    } catch (error: any) {
      console.error('[AI 生成] 生成流程失败:', error)
      await prisma.article.update({
        where: { id: articleId },
        data: { aiRewriteStatus: 'failed' },
      })
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
  } catch (error: any) {
    console.error('[AI 生成] 接口异常:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
