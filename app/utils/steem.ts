/*
 * Steemit posts, read straight from the public Steem API (CORS open, no login).
 * Votes and comments happen on steemit.com: this site only reads.
 */

const STEEM_API = 'https://api.steemit.com'
export const STEEMIT_WEB = 'https://steemit.com'

export interface SteemPost {
  /** `author/permlink`, unique */
  id: string
  author: string
  permlink: string
  title: string
  body: string
  category: string
  tags: string[]
  /** ISO with Z (the API gives UTC without a zone) */
  created: string
  updated: string
  image: string
  votes: number
  comments: number
  /** full steemit.com URL */
  url: string
}

/** Steem account names: 3–16 chars of a-z, 0-9, '.', '-'. Accepts "@name" and steemit.com/@name URLs. */
export function normalizeSteemUser(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const m = /^(?:https?:\/\/[^/]+\/)?@?([a-z0-9][a-z0-9.-]{1,14}[a-z0-9])\/?$/i.exec(raw.trim())
  return m ? m[1]!.toLowerCase() : ''
}

const asUtc = (s: unknown) => (typeof s === 'string' && s ? (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`) : '')

export function toSteemPost(r: any): SteemPost {
  let meta = r.json_metadata
  if (typeof meta === 'string') {
    try {
      meta = JSON.parse(meta)
    }
    catch {
      meta = {}
    }
  }
  meta ??= {}
  const tags: string[] = [...new Set([r.category, ...(Array.isArray(meta.tags) ? meta.tags : [])].filter((t): t is string => typeof t === 'string' && !!t))]
  const image = Array.isArray(meta.image) && typeof meta.image[0] === 'string' && /^https:\/\//.test(meta.image[0]) ? meta.image[0] : ''
  return {
    id: `${r.author}/${r.permlink}`,
    author: String(r.author ?? ''),
    permlink: String(r.permlink ?? ''),
    title: String(r.title ?? ''),
    body: String(r.body ?? ''),
    category: String(r.category ?? ''),
    tags,
    created: asUtc(r.created),
    updated: asUtc(r.updated),
    image,
    votes: Number(r.stats?.total_votes ?? r.active_votes?.length ?? 0),
    comments: Number(r.children ?? 0),
    url: `${STEEMIT_WEB}/${encodeURIComponent(r.category ?? '')}/@${r.author}/${r.permlink}`,
  }
}

async function rpc<T>(method: string, params: unknown): Promise<T> {
  const res = await fetch(STEEM_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) throw new Error(`스팀 API 오류 (${res.status})`)
  const data = await res.json()
  if (data.error) throw new Error(data.error.message || '스팀 API 오류')
  return data.result as T
}

/** The account's own posts (no resteems), newest first, up to `max`. */
export async function steemPosts(account: string, max = 500): Promise<SteemPost[]> {
  const BATCH = 20
  const all: SteemPost[] = []
  let cursor: { start_author: string, start_permlink: string } | object = {}
  while (all.length < max) {
    const got: any[] = await rpc<any[]>('bridge.get_account_posts', { sort: 'posts', account, limit: BATCH, ...cursor })
    // the cursor post itself comes back first on later pages
    const fresh = Object.keys(cursor).length ? got.slice(1) : got
    all.push(...fresh.map(toSteemPost))
    if (got.length < BATCH) break
    const last: any = got.at(-1)!
    cursor = { start_author: last.author, start_permlink: last.permlink }
  }
  return all
}

export async function steemPost(author: string, permlink: string): Promise<SteemPost | null> {
  const r = await rpc<any>('bridge.get_post', { author, permlink })
  return r && r.author ? toSteemPost(r) : null
}

/** A short plain-text excerpt for the list. */
export function steemExcerpt(body: string, len = 90): string {
  return body
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#>*_`~|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, len)
}
