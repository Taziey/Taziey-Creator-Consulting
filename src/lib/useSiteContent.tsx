import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { SiteContent } from '@/types'
import { fetchSiteContent } from './content'
import { COPY_DEFAULTS } from './copyKeys'

interface State {
  content: SiteContent | null
  loading: boolean
  error: Error | null
  /**
   * True once the first fetch has settled either way. Until then nothing on
   * the site knows what its copy says, so everything that shows copy renders a
   * skeleton instead.
   */
  ready: boolean
  refresh: () => void
}

const SiteContentContext = createContext<State>({
  content: null,
  loading: true,
  error: null,
  ready: false,
  refresh: () => {},
})

/**
 * Loads all site content once for the whole app. Sits above the router so the
 * nav and footer can read editable copy without each page refetching.
 */
export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState<Omit<State, 'refresh' | 'ready'>>({
    content: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true }))
    fetchSiteContent()
      .then((content) => {
        if (alive) setState({ content, loading: false, error: null })
      })
      .catch((error: Error) => {
        if (alive) setState({ content: null, loading: false, error })
      })
    return () => {
      alive = false
    }
  }, [nonce])

  // A visitor who hit the error state while offline gets the page back on
  // reconnect without having to find the retry button.
  useEffect(() => {
    if (!state.error) return
    const retry = () => setNonce((n) => n + 1)
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [state.error])

  const refresh = useCallback(() => setNonce((n) => n + 1), [])
  const value = useMemo(
    () => ({ ...state, ready: state.content !== null || state.error !== null, refresh }),
    [state, refresh],
  )

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>
}

export function useSiteContent(): State {
  return useContext(SiteContentContext)
}

/**
 * Reader for `site_copy`.
 *
 * Before the first fetch settles this returns `''` for every key — never a
 * built-in default. Defaults go stale the moment an admin edits a string, and
 * showing one for the split second before the real value lands is exactly the
 * "old copy flashes up" bug. Components render skeletons until `ready`.
 *
 * Once loaded, a key that has a row uses it, blank included — an admin who
 * clears a field means to clear it. A key with no row has never been edited, so
 * its default in `copyKeys.ts` *is* the current copy and is used as-is. The
 * defaults also stand in if the fetch fails outright, so the error message
 * itself has words.
 */
export function useCopy(): (key: string, fallback?: string) => string {
  const { content, error } = useSiteContent()
  return useCallback(
    (key: string, fallback?: string) => {
      if (!content && !error) return ''
      const stored = content?.copy[key]
      if (stored !== undefined) return stored
      return fallback ?? COPY_DEFAULTS[key] ?? ''
    },
    [content, error],
  )
}
