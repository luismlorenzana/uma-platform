import { spawnSync } from 'node:child_process'
import { lstatSync, realpathSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

function entry(path: string) {
  try {
    return lstatSync(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    return undefined
  }
}

const git = (cwd: string, args: string[]) => spawnSync('git', args, {
  cwd, encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' },
})

function requireIgnored(folder: string, ancestor: string) {
  const root = git(ancestor, ['rev-parse', '--show-toplevel', '--show-prefix'])
  if (root.status !== 0) {
    if (root.status === 128 && root.stderr.startsWith('fatal: not a git repository')) return
    throw new Error('Cannot verify Git protection for pack output')
  }
  const [cwd, prefix = ''] = root.stdout.split('\n')
  if (!cwd) throw new Error('Cannot verify Git protection for pack output')
  const path = join(prefix, relative(ancestor, folder))
  const ignored = path !== '.' && git(cwd, ['check-ignore', '--quiet', '--', path + sep])
  if (!ignored || ignored.status !== 0) {
    throw new Error('Pack output inside a Git working tree must be ignored. Use an ignored content/packs/ folder or a folder outside Git.')
  }
  const tracked = git(cwd, ['ls-files', '-z', '--', path + sep])
  if (tracked.status !== 0 || tracked.stdout) throw new Error('Pack output must be free of tracked files')
}

/** Resolve an output folder without creating it. Check the Git protection at both ends of a directory alias. */
export function packOutput(folder: string): string {
  const path = resolve(folder)
  let ancestor = path
  while (!entry(ancestor)) ancestor = dirname(ancestor)
  if (!statSync(ancestor).isDirectory()) throw new Error('Pack output must be a directory')
  const physical = realpathSync(ancestor)
  const output = join(physical, relative(ancestor, path))
  requireIgnored(output, physical)
  if (physical !== ancestor) {
    // An alias and the folder it names can belong to different working trees.
    for (let at = ancestor; dirname(at) !== at; at = dirname(at)) {
      if (entry(at)?.isSymbolicLink()) requireIgnored(path, dirname(at))
    }
  }
  return output
}

/** Check existing pack subtrees and temporary file names before the shared writer opens them. */
export function checkPackFiles(folder: string, files: Iterable<string>): void {
  const dirs = new Set<string>()
  for (const file of files) {
    const path = resolve(folder, file)
    if (!path.startsWith(folder + sep)) throw new Error('A pack file leaves its output folder')
    dirs.add(dirname(path))
    if (entry(path + '.tmp')?.isSymbolicLink()) throw new Error('Pack output has a symlink at a temporary file')
  }
  for (const dir of dirs) {
    if (packOutput(dir) !== dir) throw new Error('Pack output has a symlink inside its output folder')
  }
}
