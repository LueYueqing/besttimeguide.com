import { canonicalSlug, isRedirectedSlug } from './guide-seo'
import { replaceInlineImages } from './guide-covers'

/** Collapse doubled FAQ prefixes such as "### Q: Q:" and "A: **A:**". */
export function cleanFaqPrefixes(content: string): string {
  return content
    .replace(/^(#{2,4}[ \t]+)Q:[ \t]*(?:\*\*)?(?:Q(?:uestion)?[ \t]*\d*[ \t]*[:.][ \t]*(?:\*\*[ \t]*)?)+/gm, '$1Q: ')
    .replace(/^A:[ \t]*(?:(?:\*\*)?A(?:nswer)?[ \t]*\d*[ \t]*:\*\*[ \t]*|A(?:nswer)?[ \t]*\d*[ \t]*:[ \t]*)+/gm, 'A: ')
    .replace(/^A:[ \t]*\*\*A(?:nswer)?[ \t]*\d*[ \t]*:[ \t]*/gm, 'A: **')
}

const COQ10_EXTRA = `## Ubiquinone vs ubiquinol

CoQ10 supplements come in two forms. Ubiquinone is the oxidized form and is usually cheaper. Ubiquinol is the reduced form and is often marketed to older adults. The body converts between the two, and both follow the same timing rule: take the softgel with a meal that contains fat. The formulation matters too, since oil-based softgels tend to absorb better than dry powder.

## Common problems and fixes

- **Upset stomach:** Take CoQ10 in the middle of a meal. If that is not enough, ask a pharmacist whether splitting the daily amount across two meals makes sense.
- **Trouble sleeping:** Move the dose from dinner to breakfast or lunch.
- **Forgetting doses:** Keep the bottle next to something you use at the same meal every day, away from heat and direct light.

## Who should check with a doctor first

Talk to a doctor or pharmacist before starting CoQ10 if you take warfarin or another blood thinner, medicine for blood pressure or diabetes, or are having cancer treatment. The same applies if you are pregnant, breastfeeding, or have surgery coming up. Stop and get advice if you notice a rash or ongoing digestive trouble.

`

const COQ10_EXTRA_FAQ = `

### Q: Is the best time to take ubiquinol different from regular CoQ10?
A: No. Ubiquinol is also fat-soluble, so take it with a meal that contains fat at whatever time of day you can keep consistent.

### Q: Can I get enough CoQ10 from food?
A: Organ meats, fatty fish, and meat contain some CoQ10, but far less than a typical supplement. The body also makes its own, and most healthy adults do not need a supplement.`

/** Carry the useful parts of merged guides into the page they now redirect to. */
function mergeContent(slug: string, content: string): string {
  if (slug !== 'best-time-to-take-coq10' || !content.includes('(/best-time-to-take-ubiquinol-coq10)')) return content
  return content
    .replace(' Details in [best time to take ubiquinol CoQ10](/best-time-to-take-ubiquinol-coq10).', ' See the comparison below.')
    .replace(' Related reading: [when to take CoQ10 supplement](/when-is-the-best-time-to-take-coq10-supplement).', '')
    .replace('## FAQ', `${COQ10_EXTRA}## FAQ`)
    .trimEnd() + COQ10_EXTRA_FAQ
}

function rewriteRedirectedLinks(slug: string, content: string): string {
  return content.replace(
    /(?<!!)\[([^\]]+)\]\((?:https?:\/\/(?:www\.)?besttimeguide\.com)?\/([a-z0-9-]+)\/?\)/g,
    (match, label: string, target: string) => {
      if (!isRedirectedSlug(target)) return match
      const next = canonicalSlug(target)
      return next === slug ? label : `[${label}](/${next})`
    }
  )
}

export function prepareGuideContent(slug: string, content: string): string {
  return replaceInlineImages(rewriteRedirectedLinks(slug, cleanFaqPrefixes(mergeContent(slug, content || ''))))
}

function stripInline(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)?/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[*`]+/g, '')
    .replace(/(^|\s)_+|_+(?=\s|$)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function truncate(text: string, max = 160): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 3)
  const space = cut.lastIndexOf(' ')
  return `${(space > 80 ? cut.slice(0, space) : cut).replace(/[\s,;:–—-]+$/, '')}...`
}

/** Meta description from the stored summary, or the first real paragraph of the body. */
export function guideDescription(description: string | null | undefined, content: string): string {
  const stored = stripInline(description || '')
  if (stored) return truncate(stored)

  for (const block of (content || '').split(/\n\s*\n|\n(?=#|!\[)/)) {
    const lines = block
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !/^(#|\||!\[|[-*+]\s|\d+\.\s|>|-{3,}|<)/.test(line))
    const text = stripInline(lines.join(' ')).replace(/^(quick answer|short answer|summary)\s*:\s*/i, '')
    if (text.length >= 60 && !/content to be added|placeholder article/i.test(text)) return truncate(text)
  }
  return 'Find the best time with BestTimeGuide expert timing guides.'
}
