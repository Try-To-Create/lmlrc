import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { nrcCodec } from '../index'

describe('nrc codec', () => {
  it('aligns translations using an explicit tolerance', () => {
    const source = JSON.stringify({
      lrc: { version: 9, lyric: '[by:Ignored]\n[00:01.000]one' },
      tlyric: { version: 4, lyric: '[00:01.005]uno' },
      translationContributor: { nickname: 'Ignored' }
    })
    expect(nrcCodec.parse(source).lines[0].translation).toBeUndefined()
    expect(nrcCodec.parse(source, { translationToleranceMs: 5 }).lines[0].translation).toBe('uno')
  })

  it('serializes deterministic provider versions without contributors', () => {
    const text = nrcCodec.stringify({ lines: [{ start: 0, text: 'one', translation: 'uno' }] })
    const payload = JSON.parse(text)
    expect(payload.lrc.version).toBe(1)
    expect(payload.tlyric.version).toBe(1)
    expect(text).not.toContain('Contributor')
  })

  it('round-trips the full repository fixture', () => {
    const path = new URL('./cases/full/磨瀬_初音未来 (初音ミク) - icicles.nrc', import.meta.url)
    const info = nrcCodec.parse(readFileSync(path, 'utf8'))
    expect(info.lines).toHaveLength(55)
    expect(info.lines.filter((line) => line.translation !== undefined)).toHaveLength(52)
    expect(nrcCodec.parse(nrcCodec.stringify(info))).toEqual(info)
  })
})
