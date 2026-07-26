import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LyricsParseError, lrcCodec } from '../index'

describe('lrc codec', () => {
  it('parses metadata, lines, and inline translations', () => {
    const source = readFileSync(new URL('./cases/edge/basic.lrc', import.meta.url), 'utf8')
    const info = lrcCodec.parse(source)

    expect(info).toEqual({
      title: 'Example',
      artist: 'Artist',
      offset: 0,
      lines: [
        { start: 0, end: 1250, text: 'Hello', translation: '你好' },
        { start: 1250, text: 'world' }
      ]
    })
    expect(lrcCodec.stringify(info)).not.toMatch(/\[(?:by|ve|ta|tv):/)
    expect(lrcCodec.stringify(info)).toContain('[offset:0]')
  })

  it('keeps comment markers inside lyric text', () => {
    const info = lrcCodec.parse('[00:00.000]https://example.test/#part')
    expect(info.lines[0].text).toBe('https://example.test/#part')
  })

  it('supports multiple timestamps and fixed millisecond output', () => {
    const info = lrcCodec.parse('[00:01.20][00:02.345]repeat')
    expect(info.lines.map((line) => line.start)).toEqual([1200, 2345])
    expect(lrcCodec.stringify(info)).toContain('[00:01.200]repeat')
  })

  it('round-trips the full repository fixture', () => {
    const path = new URL('./cases/full/磨瀬_初音未来 (初音ミク) - icicles.lrc', import.meta.url)
    const info = lrcCodec.parse(readFileSync(path, 'utf8'))
    expect(info.lines).toHaveLength(55)
    expect(info.lines.filter((line) => line.translation !== undefined)).toHaveLength(52)
    expect(lrcCodec.parse(lrcCodec.stringify(info))).toEqual(info)
  })

  it('rejects malformed recognized timestamps', () => {
    expect(() => lrcCodec.parse('[00:broken]text')).toThrow(LyricsParseError)
  })
})
