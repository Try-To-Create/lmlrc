import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LyricsValidationError, lmlrcCodec } from '../index'

describe('lmlrc codec', () => {
  it('parses line and segment timing', () => {
    const info = lmlrcCodec.parse('[ti]Example\n[0,1000]你好{Hello}<500,500>')
    expect(info.lines[0]).toEqual({
      start: 0,
      end: 1000,
      text: '你好',
      translation: 'Hello',
      segments: [
        { text: '你', start: 0, duration: 500 },
        { text: '好', start: 500, duration: 500 }
      ]
    })
    expect(lmlrcCodec.parse(lmlrcCodec.stringify(info))).toEqual(info)
  })

  it('supports the JSON representation without sharing state', () => {
    const source = { title: 'JSON', lines: [{ start: 0, text: 'line' }] }
    const text = lmlrcCodec.stringify(source, { format: 'json' })
    const parsed = lmlrcCodec.parse(text, { format: 'json' })
    parsed.title = 'changed'
    expect(source.title).toBe('JSON')
  })

  it('round-trips the full repository fixture', () => {
    const path = new URL('./cases/full/磨瀬_初音未来 (初音ミク) - icicles.lmlrc', import.meta.url)
    const info = lmlrcCodec.parse(readFileSync(path, 'utf8'))
    expect(info.lines).toHaveLength(55)
    expect(info.lines.filter((line) => line.translation !== undefined)).toHaveLength(52)
    expect(info.lines.filter((line) => line.segments?.length)).toHaveLength(55)
    expect(lmlrcCodec.parse(lmlrcCodec.stringify(info))).toEqual(info)
  })

  it('validates segment text before serialization', () => {
    expect(() => lmlrcCodec.stringify({
      lines: [{ start: 0, text: 'a', segments: [{ text: 'b', start: 0, duration: 1 }] }]
    })).toThrow(LyricsValidationError)
  })
})
