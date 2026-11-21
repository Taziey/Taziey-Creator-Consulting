/**
 * Vercel Routing Middleware: puts the live page title and share description
 * into the served HTML.
 *
 * The site is a single-page app, so every route is served the same static
 * `index.html`. Link-preview bots (Discord, iMessage, X, Slack) and most
 * crawlers don't run JavaScript. They only ever saw whatever was hard-coded in
 * that file, which is why a description edited in /admin never showed up when
 * the link was shared. Before React could set the real title, the tab also
 * showed the hard-coded one for a moment.
 *
 * On each page request this reads the few `meta.*` keys from `site_copy`,
 * fetches the built `index.html` and rewrites its <title> and description
 * tags. If either lookup fails or is slow, the HTML is served untouched. The
 * page still works, it just falls back to the plain title in `index.html`.
 */
// The `.js` extension is required: Vercel runs this file as Node ESM, compiled
// file-by-file rather than bundled, and Node won't resolve an extensionless
// import. TypeScript maps `.js` back to `copyKeys.ts` for type-checking.
import { COPY_DEFAULTS } from './src/lib/copyKeys.js'

export const config = {
  // Page routes only: no file extensions (built assets, images, /index.html
  // itself, which this fetches below) and nothing under /api.
  matcher: ['/((?!api/|assets/|.*\\..*).*)'],
}

/** Supabase is given this long before the page is served without the live values. */
const LOOKUP_TIMEOUT_MS = 1500

const TITLE_KEYS: Record<string, string> = {
  '/': 'meta.title.home',
  '/services': 'meta.title.services',
  '/content': 'meta.title.content',
  '/contact': 'meta.title.contact',
}

function titleKeyFor(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/admin' || path.startsWith('/admin/')) return 'meta.title.admin'
  return TITLE_KEYS[path] ?? 'meta.title.not_found'
}

/** Hands the request on to Vercel's normal routing (the static file / SPA rewrite). */
function passThrough(): Response {
  return new Response(null, { headers: { 'x-middleware-next': '1' } })
}

async function withTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

/**
 * The values for `keys`. A key with a row uses it; one nobody has edited
 * falls back to its built-in default, which is what the client-side
 * `useCopy` does once loaded.
 */
async function readCopy(keys: string[]): Promise<Record<string, string>> {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Supabase env vars missing')

  const list = keys.map((k) => `"${k}"`).join(',')
  const res = await withTimeout(
    `${url}/rest/v1/site_copy?select=key,value&key=in.(${encodeURIComponent(list)})`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  )
  if (!res.ok) throw new Error(`site_copy lookup failed: ${res.status}`)
  const rows = (await res.json()) as Array<{ key: string; value: string | null }>
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value ?? '']))
  return Object.fromEntries(keys.map((k) => [k, stored[k] ?? COPY_DEFAULTS[k] ?? '']))
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Sets `content` on the meta tag whose `attr` is `name`. */
function setMeta(html: string, attr: 'name' | 'property', name: string, value: string): string {
  const pattern = new RegExp(`(<meta\\s+${attr}="${name}"\\s+content=")[^"]*(")`)
  return html.replace(pattern, (_match, open: string, close: string) => open + escapeHtml(value) + close)
}

export default async function middleware(request: Request): Promise<Response> {
  if (request.method !== 'GET') return passThrough()

  const titleKey = titleKeyFor(new URL(request.url).pathname)

  try {
    const [page, copy] = await Promise.all([
      withTimeout(new URL('/index.html', request.url).toString()),
      readCopy([titleKey, 'meta.description', 'brand.wordmark']),
    ])
    if (!page.ok) return passThrough()

    const title = copy[titleKey]
    const description = copy['meta.description']
    const siteName = copy['brand.wordmark']

    let html = await page.text()
    if (title) {
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
      html = setMeta(html, 'property', 'og:title', title)
      html = setMeta(html, 'name', 'twitter:title', title)
    }
    if (siteName) html = setMeta(html, 'property', 'og:site_name', siteName)
    html = setMeta(html, 'name', 'description', description)
    html = setMeta(html, 'property', 'og:description', description)
    html = setMeta(html, 'name', 'twitter:description', description)

    return new Response(html, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        // Same as Vercel serves static HTML with: always revalidate, so an
        // admin edit is live on the next request.
        'cache-control': 'public, max-age=0, must-revalidate',
      },
    })
  } catch {
    return passThrough()
  }
}
