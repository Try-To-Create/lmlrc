import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LyricsParseError, qrcCodec } from '../index'

describe('qrc codec', () => {
  it('round-trips XML entities and timed segments', () => {
    const info = {
      title: 'A & B',
      lines: [{
        start: 0,
        end: 1000,
        text: '<hello>',
        translation: '"你好" & 再见',
        segments: [{ text: '<hello>', start: 0, duration: 1000 }]
      }]
    }
    const xml = qrcCodec.stringify(info)
    expect(xml).toContain('&amp;')
    expect(qrcCodec.parse(xml)).toEqual(info)
  })

  it('produces deterministic output', () => {
    const info = { lines: [{ start: 0, text: 'line' }] }
    expect(qrcCodec.stringify(info)).toBe(qrcCodec.stringify(info))
    expect(qrcCodec.stringify(info)).toContain('SaveTime="0"')
  })

  it('round-trips the full repository fixture', () => {
    const path = new URL('./cases/full/磨瀬_初音未来 (初音ミク) - icicles.qrc', import.meta.url)
    const info = qrcCodec.parse(readFileSync(path, 'utf8'))
    expect(info.lines).toHaveLength(55)
    expect(info.lines.filter((line) => line.translation !== undefined)).toHaveLength(52)
    expect(info.lines.filter((line) => line.segments?.length)).toHaveLength(55)
    expect(qrcCodec.parse(qrcCodec.stringify(info))).toEqual(info)
  })

  it('rejects invalid XML', () => {
    expect(() => qrcCodec.parse('<QrcInfos>')).toThrow(LyricsParseError)
  })

  it('rejects XML well-formedness violations disabled by validator defaults', () => {
    const xml = qrcCodec.stringify({ lines: [{ start: 0, text: 'line' }] })
    const invalidDocuments = [
      `${xml}<extra/>`,
      xml.replace('LyricType="1"', 'LyricType="<"'),
      xml.replace('<QrcHeadInfo', '<!-- bad -- comment --><QrcHeadInfo'),
      xml.replace('<QrcHeadInfo', 'bad]]><QrcHeadInfo')
    ]

    for (const invalid of invalidDocuments) {
      expect(() => qrcCodec.parse(invalid)).toThrow(LyricsParseError)
    }
  })
})
