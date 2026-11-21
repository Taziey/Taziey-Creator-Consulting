import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — copy .env.example to .env and fill them in.',
  )
}

/** A request that hasn't answered by now is treated as failed and retried. */
const REQUEST_TIMEOUT_MS = 8000

/**
 * `fetch` with a deadline. The browser never times a request out on its own, so
 * one stalled connection (a waking laptop, a flaky mobile network) would
 * otherwise leave the page on its skeleton forever.
 */
function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  const outer = init.signal
  if (outer) {
    if (outer.aborted) controller.abort()
    else outer.addEventListener('abort', () => controller.abort(), { once: true })
  }
  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer))
}

/**
 * Session-aware client for the admin: sign-in, and every write. Every table is
 * world-readable and admin-writable via RLS, so the signed-in session is what
 * unlocks writes.
 */
export const supabase = createClient(url, anonKey)

/**
 * Anonymous, session-less client for the public site's reads.
 *
 * Kept apart from `supabase` on purpose. A query through the session-aware
 * client first waits for auth to initialise — and, for anyone who has signed in
 * to /admin on this browser, for an expired access token to be refreshed over
 * the network. That refresh is retried for up to 30s and has no timeout of its
 * own, so a stalled one held every public query behind it and the site sat on
 * its loading skeleton. The tables are world-readable, so the public site never
 * needed the session in the first place.
 */
export const publicDb = createClient(url, anonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    storageKey: 'taziey-public',
  },
  global: { fetch: fetchWithTimeout },
})

/** For the raw Storage upload in the admin, which needs progress events the client doesn't expose. */
export { url as supabaseUrl, anonKey as supabaseAnonKey }
