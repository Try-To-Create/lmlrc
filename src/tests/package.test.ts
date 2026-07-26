import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as api from '../index'

describe('package surface', () => {
  it('exports exactly the public v2 runtime surface', () => {
    expect(Object.keys(api).sort()).toEqual([
      'LyricsCodecRegistry',
      'LyricsParseError',
      'LyricsValidationError',
      'UnknownLyricsFormatError',
      'builtInCodecs',
      'createCodecRegistry',
      'lmlrcCodec',
      'lrcCodec',
      'nrcCodec',
      'qrcCodec'
    ])
  })

  it('declares the ESM entrypoint and v2 version', () => {
    const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
    expect(packageJson.version).toBe('2.0.0')
    expect(packageJson.unpkg).toBe('./dist/index.js')
    expect(packageJson.jsdelivr).toBe('./dist/index.js')
    expect(packageJson.repository.url).toBe('git+https://github.com/Try-To-Create/lmlrc.git')
    expect(packageJson.publishConfig.registry).toBe('https://registry.npmjs.org/')
    expect(packageJson.exports['.'].import).toBe('./dist/index.js')
    expect(packageJson.exports['.'].types).toBe('./dist/index.d.ts')
  })
})
