import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { env } from 'node:process'

const PER_PAGE = 100
const MAX_PAGES = 5
const TIMEOUT_MS = 4000
const MOCK_ORG_STARS = 76

interface _RepoSummary {
  stargazers_count?: number
}

interface _UserSummary {
  login?: string
  name?: string | null
  avatar_url?: string
  html_url?: string
}

export interface GithubMember {
  handle: string
  name: string
  avatar: string
  href: string
}

let last_known_stars: number | null = null
const last_known_members = new Map<string, GithubMember>()

/**
 * Resolves `GITHUB_TOKEN` from `process.env`, falling back to the local
 * gitignored `.env` file during `vite dev` so adding a token works without
 * restarting the dev server.
 */
function read_local_token(): string | undefined {
  const path = resolve('.env')
  if (!existsSync(path)) {
    return undefined
  }
  const match = /^GITHUB_TOKEN=(.+)$/m.exec(readFileSync(path, 'utf8'))
  return match?.[1]?.trim().replace(/^['"]|['"]$/g, '')
}

function github_token(): string | undefined {
  if (env.GITHUB_TOKEN) {
    return env.GITHUB_TOKEN
  }
  return import.meta.env.DEV ? read_local_token() : undefined
}

function request_headers(token: string | undefined): HeadersInit {
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'ekesti-site',
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  return headers
}

function fallback_member(handle: string): GithubMember {
  return (
    last_known_members.get(handle) ?? {
      handle,
      name: handle,
      avatar: `https://github.com/${handle}.png?size=128`,
      href: `https://github.com/${handle}`,
    }
  )
}

async function fetch_page(
  fetcher: typeof fetch,
  org: string,
  page: number,
  headers: HeadersInit,
): Promise<_RepoSummary[] | null> {
  const url = `https://api.github.com/orgs/${org}/repos?type=public&per_page=${PER_PAGE}&page=${page}`
  let response = await fetcher(url, {
    headers,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (response.status === 403 || response.status === 404) {
    response = await fetcher(url, {
      headers: request_headers(undefined),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  }
  if (!response.ok) {
    return null
  }
  const body: unknown = await response.json()
  return Array.isArray(body) ? (body as _RepoSummary[]) : null
}

function sum_stars(repos: readonly _RepoSummary[]): number {
  return repos.reduce(
    (total, repo) => total + (repo.stargazers_count ?? 0),
    0,
  )
}

async function collect_stars(
  fetcher: typeof fetch,
  org: string,
  headers: HeadersInit,
  page: number,
  acc: number,
): Promise<number | null> {
  const repos = await fetch_page(fetcher, org, page, headers)
  if (!repos) {
    return null
  }
  const total = acc + sum_stars(repos)
  if (repos.length < PER_PAGE || page >= MAX_PAGES) {
    return total
  }
  return collect_stars(fetcher, org, headers, page + 1, total)
}

function display_name(user: _UserSummary, handle: string): string {
  const trimmed = user.name?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : (user.login ?? handle)
}

function to_member(handle: string, user: _UserSummary): GithubMember {
  return {
    handle: user.login ?? handle,
    name: display_name(user, handle),
    avatar: user.avatar_url ?? `https://github.com/${handle}.png?size=128`,
    href: user.html_url ?? `https://github.com/${handle}`,
  }
}

async function fetch_member(
  fetcher: typeof fetch,
  handle: string,
  headers: HeadersInit,
): Promise<GithubMember> {
  try {
    const response = await fetcher(
      `https://api.github.com/users/${handle}`,
      {
        headers,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    )
    if (!response.ok) {
      return fallback_member(handle)
    }
    const member = to_member(
      handle,
      (await response.json()) as _UserSummary,
    )
    last_known_members.set(handle, member)
    return member
  } catch {
    return fallback_member(handle)
  }
}

/**
 * Fetches total public star count across the GitHub organization for
 * SSR/ISR. Returns a fixed mock (`76`) during local `vite dev` when no
 * `GITHUB_TOKEN` is present, and falls back to the last known count on
 * error.
 */
export async function fetch_org_stars(
  fetcher: typeof fetch,
  org: string,
): Promise<number | null> {
  const token = github_token()
  if (import.meta.env.DEV && !token) {
    return MOCK_ORG_STARS
  }
  try {
    const total = await collect_stars(
      fetcher,
      org,
      request_headers(token),
      1,
      0,
    )
    if (total !== null) {
      last_known_stars = total
    }
    return last_known_stars
  } catch {
    return last_known_stars
  }
}

/**
 * Fetches GitHub profile summaries (display name + avatar URL) for team
 * members under Vercel ISR.
 */
export async function fetch_members(
  fetcher: typeof fetch,
  handles: readonly string[],
): Promise<GithubMember[]> {
  const token = github_token()
  if (import.meta.env.DEV && !token) {
    return handles.map(fallback_member)
  }
  const headers = request_headers(token)
  return Promise.all(
    handles.map((handle) => fetch_member(fetcher, handle, headers)),
  )
}
