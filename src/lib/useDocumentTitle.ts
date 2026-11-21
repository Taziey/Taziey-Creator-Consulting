import { useEffect } from 'react'
import { useCopy } from './useSiteContent'

/**
 * Sets the browser tab title from an editable copy key.
 *
 * The served HTML already carries the right title for the page it was served
 * for (injected by `middleware.ts`), so on first load this only confirms it.
 * It matters on client-side navigation. `useCopy` returns '' until `site_copy`
 * has loaded, and an empty title is skipped, so the tab never shows a stale
 * built-in default.
 */
export function useDocumentTitle(key: string): void {
  const copy = useCopy()
  const title = copy(key)

  useEffect(() => {
    if (title) document.title = title
  }, [title])
}

/**
 * Keeps the description meta tags in step with the editable value for anything
 * reading the live DOM. Link previews and crawlers don't run JavaScript. They
 * read the served HTML, which `middleware.ts` fills in from `site_copy`.
 */
export function useMetaDescription(key = 'meta.description'): void {
  const copy = useCopy()
  const description = copy(key)

  useEffect(() => {
    if (!description) return
    document
      .querySelectorAll<HTMLMetaElement>(
        'meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]',
      )
      .forEach((tag) => {
        tag.content = description
      })
  }, [description])
}
