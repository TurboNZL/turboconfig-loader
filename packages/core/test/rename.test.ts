import { describe, it, expect } from 'vitest'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as nodePath from 'node:path'
import { execFileSync } from 'node:child_process'
import { adoptOldRefs, instancePaths, detectInstalls, locateExtracted, type Host, type Manifest } from '../src/index.js'

const git = (dir: string, ...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' }).trim()

describe('rename 2026-12-09: old names are adopted', () => {
  it('moves the sync bookmarks and the name-change backup to the new ref names, and a new one wins', async () => {
    const d = fs.mkdtempSync(nodePath.join(os.tmpdir(), 'rn-'))
    git(d, 'init', '-q'); git(d, '-c', 'user.name=a', '-c', 'user.email=a@a', 'commit', '-q', '--allow-empty', '-m', 'one')
    const one = git(d, 'rev-parse', 'HEAD')
    git(d, '-c', 'user.name=a', '-c', 'user.email=a@a', 'commit', '-q', '--allow-empty', '-m', 'two')
    const two = git(d, 'rev-parse', 'HEAD')
    git(d, 'update-ref', 'refs/obs-config-loader/synced/aaa', one)
    git(d, 'update-ref', 'refs/obs-config-loader/synced/bbb', one)
    git(d, 'update-ref', 'refs/turboconfig-loader/synced/bbb', two)
    git(d, 'update-ref', 'refs/obs-config-loader-backup/before-name-change', one)
    await adoptOldRefs(d)
    expect(git(d, 'rev-parse', 'refs/turboconfig-loader/synced/aaa')).toBe(one)
    expect(git(d, 'rev-parse', 'refs/turboconfig-loader/synced/bbb')).toBe(two)
    expect(git(d, 'rev-parse', 'refs/turboconfig-loader-backup/before-name-change')).toBe(one)
    expect(git(d, 'for-each-ref', 'refs/obs-config-loader', 'refs/obs-config-loader-backup')).toBe('')
  })

  const fake = (tree: string[]): Host => ({ platform: 'linux', home: '/home/u', env: {}, exists: (p) => tree.includes(p), isDir: () => true, listDir: () => [] })
  it('an instance made under the old folder stays there; new ones use the new folder', () => {
    const [native] = detectInstalls(fake(['/usr/bin/obs']))
    const oldRoot = '/home/u/.local/share/obs-config-loader/instances/x'
    const old = instancePaths(native, fake(['/usr/bin/obs', oldRoot]), 'x')
    expect(old.ok && old.paths.configHome).toBe(oldRoot + '/config')
    const fresh = instancePaths(native, fake(['/usr/bin/obs']), 'x')
    expect(fresh.ok && fresh.paths.configHome).toBe('/home/u/.local/share/turboconfig-loader/instances/x/config')
  })

  it('finds files a setup put under either folder name', () => {
    const cfg = fs.mkdtempSync(nodePath.join(os.tmpdir(), 'cfg-'))
    const m = { id: 'abc', assets: [{ id: 'a1', filename: 'x.png' }, { id: 'a2', filename: 'y.png' }] } as unknown as Manifest
    for (const [dir, id, f] of [['obs-config-loader', 'a1', 'x.png'], ['turboconfig-loader', 'a2', 'y.png']]) {
      fs.mkdirSync(nodePath.join(cfg, dir, 'abc', 'media', id), { recursive: true }); fs.writeFileSync(nodePath.join(cfg, dir, 'abc', 'media', id, f), 'x')
    }
    const found = locateExtracted(m, [cfg])
    expect(Object.keys(found).sort()).toEqual(['a1', 'a2'])
  })
})
