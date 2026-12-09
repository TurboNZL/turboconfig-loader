import { describe, it, expect } from 'vitest'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { adoptOldUserData, pickPresetsRoot } from './migrate'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'migrate-'))

describe('adoptOldUserData', () => {
  it('copies the old settings once and never overwrites what the new folder has', () => {
    const appData = tmp()
    const old = path.join(appData, '@obs-config-loader', 'desktop')
    fs.mkdirSync(path.join(old, 'Local Storage'), { recursive: true })
    fs.writeFileSync(path.join(old, 'settings.json'), '{"repos":[1]}')
    fs.writeFileSync(path.join(old, 'github.bin'), 'x')
    fs.writeFileSync(path.join(old, 'Local Storage', 'a'), 'ls')
    fs.writeFileSync(path.join(old, 'Cookies'), 'not copied')
    const next = path.join(appData, 'turboconfig-loader')
    fs.mkdirSync(next)
    fs.writeFileSync(path.join(next, 'github.bin'), 'new')
    expect(adoptOldUserData(appData, next).sort()).toEqual(['Local Storage', 'settings.json'])
    expect(fs.readFileSync(path.join(next, 'settings.json'), 'utf8')).toBe('{"repos":[1]}')
    expect(fs.readFileSync(path.join(next, 'github.bin'), 'utf8')).toBe('new')
    expect(fs.existsSync(path.join(next, 'Cookies'))).toBe(false)
    expect(fs.existsSync(path.join(old, 'settings.json'))).toBe(true) // the old copy is left alone
    expect(adoptOldUserData(appData, next)).toEqual([])
  })
  it('does nothing without an old folder', () => {
    const appData = tmp()
    expect(adoptOldUserData(appData, path.join(appData, 'turboconfig-loader'))).toEqual([])
  })
})

describe('pickPresetsRoot', () => {
  it('keeps new presets beside the old ones until the new folder exists', () => {
    const has = (s: string[]) => (p: string) => s.includes(p)
    expect(pickPresetsRoot('/n', ['/o'], has(['/o']))).toBe('/o')
    expect(pickPresetsRoot('/n', ['/o'], has(['/o', '/n']))).toBe('/n')
    expect(pickPresetsRoot('/n', ['/o'], has([]))).toBe('/n')
  })
})
