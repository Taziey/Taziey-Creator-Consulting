import { publicDb } from './supabase'
import type {
  ContactChannel,
  Creator,
  Niche,
  PackagingFlip,
  Service,
  ServiceCategory,
  SiteContent,
  Stat,
  Video,
} from '@/types'

/**
 * Single read seam for every piece of editable site content.
 *
 * One round of parallel selects against the public, world-readable tables. The
 * admin editors write to the same tables, so anything saved in /admin shows up
 * here on the next load.
 *
 * Goes through the session-less `publicDb` client, and retries a failed or
 * timed-out round before giving up — see `supabase.ts` for why a single stalled
 * request used to leave the site loading forever.
 */
export async function fetchSiteContent(): Promise<SiteContent> {
  let lastError: unknown
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, RETRY_BASE_MS * attempt))
    try {
      return await fetchOnce()
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

/** Tries before showing the error state, and the back-off step between them. */
const ATTEMPTS = 3
const RETRY_BASE_MS = 700

async function fetchOnce(): Promise<SiteContent> {
  const [categories, services, creators, stats, niches, videos, flips, contact, copy] =
    await Promise.all([
      publicDb.from('service_categories').select('*').order('sort_order'),
      publicDb.from('services').select('*').order('sort_order'),
      publicDb.from('creators').select('*').order('sort_order'),
      publicDb.from('stats').select('*').order('sort_order'),
      publicDb.from('niches').select('*').order('sort_order'),
      publicDb.from('videos').select('*').order('sort_order'),
      publicDb.from('packaging_flips').select('*').order('sort_order'),
      publicDb.from('contact_channels').select('*').order('sort_order'),
      publicDb.from('site_copy').select('key, value'),
    ])

  const failed = [categories, services, creators, stats, niches, videos, flips, contact, copy].find(
    (r) => r.error,
  )
  if (failed?.error) throw new Error(failed.error.message)

  return {
    categories: (categories.data ?? []).map(toCategory),
    services: (services.data ?? []).map(toService),
    creators: (creators.data ?? []).map(toCreator),
    stats: (stats.data ?? []).map(toStat),
    niches: (niches.data ?? []).map(toNiche),
    videos: (videos.data ?? []).map(toVideo),
    flips: (flips.data ?? []).map(toFlip),
    contact: (contact.data ?? []).map(toChannel),
    copy: Object.fromEntries((copy.data ?? []).map((row: Row) => [row.key, row.value ?? ''])),
  }
}

/* Row mappers — snake_case columns to the camelCase shapes in `src/types.ts`. */

type Row = Record<string, any>

const toCategory = (r: Row): ServiceCategory => ({
  id: r.id,
  name: r.name,
  blurb: r.blurb ?? '',
  order: r.sort_order,
})

const toService = (r: Row): Service => ({
  id: r.id,
  order: r.sort_order,
  name: r.name,
  category: r.category,
  description: r.description ?? '',
})

const toCreator = (r: Row): Creator => ({
  id: r.id,
  name: r.name,
  subscribers: r.subscribers ?? '',
  avatarUrl: r.avatar_url,
  order: r.sort_order,
})

const toStat = (r: Row): Stat => ({
  id: r.id,
  value: r.value ?? '',
  label: r.label ?? '',
  note: r.note ?? '',
  order: r.sort_order,
})

const toNiche = (r: Row): Niche => ({
  id: r.id,
  name: String(r.name),
  iconUrl: r.icon_url,
  order: r.sort_order,
})

const toVideo = (r: Row): Video => ({
  id: r.id,
  title: r.title ?? '',
  creator: r.creator ?? '',
  views: r.views ?? '',
  niche: r.niche ?? '',
  thumbnailUrl: r.thumbnail_url,
  youtubeUrl: r.youtube_url,
  youtubeId: r.youtube_id,
  game: r.game ?? '',
  duration: r.duration ?? '',
  publishedAt: r.published_at,
  likes: r.likes ?? '',
  channelUrl: r.channel_url,
  featured: !!r.featured,
  rotatorColumn: r.rotator_column,
  rotatorPosition: r.rotator_position,
  order: r.sort_order,
})

const toFlip = (r: Row): PackagingFlip => ({
  id: r.id,
  creator: r.creator ?? '',
  lift: r.lift ?? '',
  title: r.title ?? '',
  beforeUrl: r.before_url,
  afterUrl: r.after_url,
  videoId: r.video_id,
  order: r.sort_order,
})

const toChannel = (r: Row): ContactChannel => ({
  id: r.id,
  kind: r.kind,
  label: r.label ?? '',
  handle: r.handle ?? '',
  href: r.href,
  blurb: r.blurb ?? '',
  order: r.sort_order,
})

/* Derived views over the content -------------------------------------------- */

/**
 * The rotator's videos bucketed by their `rotator_column`, each column ordered
 * by `rotator_position`. Only `heroSlides` reads this now that the home page
 * shows one filmstrip instead of three crossfading columns.
 */
function rotatorColumns(videos: Video[]): Video[][] {
  const columns: Video[][] = [[], [], []]
  videos
    .filter((v) => v.rotatorColumn && v.rotatorColumn >= 1 && v.rotatorColumn <= 3)
    .sort((a, b) => (a.rotatorPosition ?? 0) - (b.rotatorPosition ?? 0))
    .forEach((v) => columns[v.rotatorColumn! - 1].push(v))
  return columns.filter((c) => c.length > 0)
}

/**
 * Flat slide order for the hero filmstrip. Reads the same
 * `rotator_column` / `rotator_position` fields as the grid did, but walks them
 * row-major so consecutive slides come from different columns and the strip
 * doesn't show one creator three times in a row.
 */
export function heroSlides(videos: Video[]): Video[] {
  const columns = rotatorColumns(videos)
  const depth = Math.max(0, ...columns.map((c) => c.length))
  const slides: Video[] = []
  for (let row = 0; row < depth; row += 1) {
    for (const column of columns) {
      if (column[row]) slides.push(column[row])
    }
  }
  return slides.length > 0 ? slides : videos.filter((v) => v.featured)
}

/**
 * A display view count — "807K", "1.2M", "12,400" — as a number, for sorting.
 * Anything unparseable counts as zero, so it sorts last.
 */
export function viewCount(views: string): number {
  const match = views.replace(/,/g, '').trim().match(/^([\d.]+)\s*([kmb])?/i)
  if (!match) return 0
  const scale: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9 }
  return parseFloat(match[1]) * (scale[match[2]?.toLowerCase() ?? ''] ?? 1)
}

/** Highest view count first. Array sort is stable, so ties keep their admin order. */
export function byViewsDesc(videos: Video[]): Video[] {
  return [...videos].sort((a, b) => viewCount(b.views) - viewCount(a.views))
}

export function channelOfKind(
  contact: ContactChannel[],
  kind: ContactChannel['kind'],
): ContactChannel | undefined {
  return contact.find((c) => c.kind === kind)
}
