import { describe, expect, it } from 'vitest'
import {
  UnknownLyricsFormatError,
  builtInCodecs,
  createCodecRegistry,
  type LyricsCodec
} from '../index'

interface CustomParseOptions {
  uppercase?: boolean
}

interface CustomStringifyOptions {
  separator?: string
}

const customCodec: LyricsCodec<CustomParseOptions, CustomStringifyOptions, 'custom'> = {
  format: 'custom',
  parse: (text, options) => ({
    lines: [{ start: 0, text: options?.uppercase ? text.toUpperCase() : text }]
  }),
  stringify: (info, options) => info.lines.map((line) => line.text).join(options?.separator ?? '\n')
}

describe('codec registry', () => {
  it('registers built-in and external codecs', () => {
    const registry = createCodecRegistry(builtInCodecs)
    registry.register(customCodec)
    expect(registry.has('custom')).toBe(true)
    expect(registry.parse(customCodec, 'hello', { uppercase: true }).lines[0].text).toBe('HELLO')
    expect(registry.list()).toEqual(['lrc', 'lmlrc', 'nrc', 'qrc', 'custom'])
  })

  it('rejects duplicates unless override is explicit', () => {
    const registry = createCodecRegistry([customCodec])
    expect(() => registry.register(customCodec)).toThrow(/already registered/)
    expect(() => registry.register(customCodec, { override: true })).not.toThrow()
  })

  it('keeps registry instances isolated and reports unknown formats', () => {
    const first = createCodecRegistry([customCodec])
    const second = createCodecRegistry()
    expect(first.has('custom')).toBe(true)
    expect(second.has('custom')).toBe(false)
    expect(() => second.parse('custom', '')).toThrow(UnknownLyricsFormatError)
  })

  it('preserves codec-specific option types', () => {
    const registry = createCodecRegistry(builtInCodecs)
    registry.register(customCodec)

    if (false) {
      registry.parse('qrc', '', { translationToleranceMs: 5 })
      registry.stringify('qrc', { lines: [] }, { saveTime: 0, version: 100 })
      registry.parse(customCodec, '', { uppercase: true })
      registry.stringify(customCodec, { lines: [] }, { separator: ',' })

      // @ts-expect-error stringify-only QRC options are not valid parse options.
      registry.parse('qrc', '', { saveTime: 0 })
      // @ts-expect-error custom stringify options are not valid parse options.
      registry.parse(customCodec, '', { separator: ',' })
      // @ts-expect-error custom parse options are not valid stringify options.
      registry.stringify(customCodec, { lines: [] }, { uppercase: true })
    }

    expect(registry.has('custom')).toBe(true)
  })

  it('rejects a stale codec selector after override', () => {
    const registry = createCodecRegistry()
    registry.register(customCodec)
    registry.register({ ...customCodec }, { override: true })

    expect(() => registry.parse(customCodec, 'hello')).toThrow(/no longer registered/)
  })
})
