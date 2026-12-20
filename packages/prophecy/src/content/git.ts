import { execFile } from 'node:child_process'
import { realpath } from 'node:fs/promises'
import { relative } from 'node:path'
import { promisify } from 'node:util'

const exec_file = promisify(execFile)

const DATE_MARKER = '__PROPHECY_DATE__'
const GIT_TIMEOUT_MS = 5000
const GIT_MAX_BUFFER = 16 * 1024 * 1024

async function git_exec(
  cwd: string,
  args: readonly string[],
): Promise<string | undefined> {
  try {
    const { stdout } = await exec_file('git', [...args], {
      cwd,
      timeout: GIT_TIMEOUT_MS,
      maxBuffer: GIT_MAX_BUFFER,
    })

    return stdout
  } catch {
    return undefined
  }
}

function normalize_git_path(git_root: string, absolute: string): string {
  return relative(git_root, absolute).replaceAll('\\', '/')
}

function collect_scopes(paths: readonly string[]): string[] {
  const scopes = new Set<string>()

  for (const rel of paths) {
    if (rel.startsWith('..')) continue
    const [top] = rel.split('/')

    if (top) scopes.add(top)
  }

  return [...scopes].toSorted()
}

function parse_commit_date(line: string): Date | undefined {
  const parsed = new Date(line.slice(DATE_MARKER.length))

  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

function record_git_file(
  line: string,
  current: Date | undefined,
  wanted: ReadonlyMap<string, string>,
  found: Map<string, Date>,
): void {
  const absolute = current ? wanted.get(line) : undefined

  if (absolute && current && !found.has(absolute)) {
    found.set(absolute, current)
  }
}

function parse_git_log(
  stdout: string,
  wanted: ReadonlyMap<string, string>,
): Map<string, Date> {
  const found = new Map<string, Date>()
  let current: Date | undefined

  for (const raw of stdout.split(/\r?\n/)) {
    const line = raw.trim()

    if (!line) continue
    if (line.startsWith(DATE_MARKER)) {
      current = parse_commit_date(line)
      continue
    }
    record_git_file(line, current, wanted, found)
    if (found.size === wanted.size) break
  }

  return found
}

async function safe_realpath(path: string): Promise<string> {
  try {
    return await realpath(path)
  } catch {
    return path
  }
}

async function map_wanted_files(
  git_root: string,
  files: readonly string[],
): Promise<Map<string, string>> {
  const real_root = await safe_realpath(git_root)
  const resolved = await Promise.all(
    files.map(
      async (absolute) =>
        [absolute, await safe_realpath(absolute)] as const,
    ),
  )
  const wanted = new Map<string, string>()

  for (const [absolute, real] of resolved) {
    const rel = normalize_git_path(real_root, real)

    if (!rel.startsWith('..')) wanted.set(rel, absolute)
  }

  return wanted
}

async function query_git_log(
  git_root: string,
  wanted: ReadonlyMap<string, string>,
): Promise<ReadonlyMap<string, Date>> {
  const scopes = collect_scopes([...wanted.keys()])

  if (scopes.length === 0) return new Map()
  const stdout = await git_exec(git_root, [
    'log',
    `--format=${DATE_MARKER}%cI`,
    '--name-only',
    '--no-renames',
    '--',
    ...scopes,
  ])

  return stdout ? parse_git_log(stdout, wanted) : new Map()
}

/**
 * Runs a single batched `git log` command to find the latest commit date
 * for each requested file. Gracefully returns an empty map when Git is
 * unavailable, the directory is not a repository, or files are untracked.
 */
export async function read_git_last_updated(
  root: string,
  files: readonly string[],
): Promise<ReadonlyMap<string, Date>> {
  if (files.length === 0) return new Map()

  const git_root = (
    await git_exec(root, ['rev-parse', '--show-toplevel'])
  )?.trim()

  if (!git_root) return new Map()
  return query_git_log(git_root, await map_wanted_files(git_root, files))
}
