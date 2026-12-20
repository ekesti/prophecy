export type ForgeKind =
  | 'github'
  | 'gitlab'
  | 'codeberg'
  | 'bitbucket'
  | 'git'

export interface ForgeRepo {
  readonly url: string
  readonly branch: string
  readonly dir?: string
}

interface _ParsedRepoUrl {
  readonly host: string
  readonly path: string
}

function parse_repo_url(url: string): _ParsedRepoUrl | undefined {
  try {
    const parsed = new URL(url.trim())
    const host = parsed.hostname.toLowerCase()
    const path = parsed.pathname
      .replace(/^\/+|\/+$/g, '')
      .replace(/\.git$/i, '')

    return { host, path }
  } catch {
    return undefined
  }
}

function is_host_or_sub(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`)
}

const FORGE_HOST_RULES: readonly (readonly [
  ForgeKind,
  readonly string[],
])[] = [
  ['github', ['github']],
  ['gitlab', ['gitlab']],
  ['codeberg', ['codeberg', 'forgejo', 'gitea']],
  ['bitbucket', ['bitbucket']],
]

function detect_from_host(host: string): ForgeKind {
  const match = FORGE_HOST_RULES.find(([, tokens]) =>
    tokens.some((token) => host.includes(token)),
  )

  return match ? match[0] : 'git'
}

/**
 * Detects the Git forge kind for a repository URL.
 *
 * Recognizes GitHub (including Enterprise hosts), GitLab (including
 * self-hosted instances), Codeberg / Forgejo / Gitea, and Bitbucket; falls
 * back to `'git'` for unknown hosts.
 */
export function detectForge(url: string): ForgeKind {
  const parsed = parse_repo_url(url)

  return parsed ? detect_from_host(parsed.host) : 'git'
}

function codeberg_brand(host: string): string {
  if (is_host_or_sub(host, 'codeberg.org')) return 'Codeberg'
  if (host.includes('forgejo')) return 'Forgejo'
  if (host.includes('gitea')) return 'Gitea'
  return 'Codeberg'
}

const FORGE_BRANDS: Readonly<Record<Exclude<ForgeKind, 'git'>, string>> = {
  github: 'GitHub',
  gitlab: 'GitLab',
  codeberg: 'Codeberg',
  bitbucket: 'Bitbucket',
}

function forge_brand(
  kind: Exclude<ForgeKind, 'git'>,
  host: string,
): string {
  return kind === 'codeberg' ? codeberg_brand(host) : FORGE_BRANDS[kind]
}

/**
 * Formats a concise human-readable label for a repository URL (for example
 * `GitHub: owner/repo`, `GitLab: group/repo`, `Codeberg: owner/repo`,
 * `Bitbucket: owner/repo`, or `host/owner/repo` for generic Git hosts).
 */
export function forgeLabel(url: string): string {
  const trimmed = url.trim()
  const parsed = parse_repo_url(trimmed)

  if (!parsed) return trimmed
  const kind = detect_from_host(parsed.host)

  if (kind === 'git') {
    return parsed.path ? `${parsed.host}/${parsed.path}` : parsed.host
  }
  const brand = forge_brand(kind, parsed.host)

  return parsed.path ? `${brand}: ${parsed.path}` : brand
}

function normalize_origin(url: string): string {
  return url
    .trim()
    .replace(/\/+$/, '')
    .replace(/\.git$/i, '')
}

function normalize_file_path(file_path: string): string {
  return file_path.replace(/\\/g, '/').replace(/^\/+/, '')
}

const BLOB_SEGMENTS: Readonly<Record<ForgeKind, string>> = {
  github: 'blob',
  gitlab: '-/blob',
  codeberg: 'src/branch',
  bitbucket: 'src',
  git: 'blob',
}

const EDIT_SEGMENTS: Readonly<Record<ForgeKind, string>> = {
  github: 'edit',
  gitlab: '-/edit',
  codeberg: '_edit',
  bitbucket: 'src',
  git: 'edit',
}

function build_forge_url(
  repo: ForgeRepo,
  file_path: string,
  segments: Readonly<Record<ForgeKind, string>>,
): string {
  const origin = normalize_origin(repo.url)
  const kind = detectForge(origin)
  const clean = normalize_file_path(file_path)

  return `${origin}/${segments[kind]}/${repo.branch}/${clean}`
}

/**
 * Builds the web viewer (blob) URL for a repository-relative `filePath` on
 * `repo`, using the appropriate path convention for GitHub, GitLab,
 * Codeberg / Gitea / Forgejo, or Bitbucket.
 */
export function forgeBlobUrl(repo: ForgeRepo, filePath: string): string {
  return build_forge_url(repo, filePath, BLOB_SEGMENTS)
}

/**
 * Builds the web editor URL for a repository-relative `filePath` on `repo`,
 * using the appropriate path convention for GitHub, GitLab, Codeberg /
 * Gitea / Forgejo, or Bitbucket.
 */
export function forgeEditUrl(repo: ForgeRepo, filePath: string): string {
  return build_forge_url(repo, filePath, EDIT_SEGMENTS)
}
