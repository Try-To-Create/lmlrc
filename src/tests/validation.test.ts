import { describe, expect, it } from 'vitest'
import type { LyricInfo } from '../index'
import { LyricsValidationError, lrcCodec } from '../index'

describe('lyric model validation', () => {
  it.each([
    null,
    [],
    {},
    { lines: [null] },
    { lines: [{ start: 0, text: 'line', segments: {} }] },
    { lines: [{ start: 0, text: 'line', segments: [null] }] },
    { lines: [{ start: 0, text: '1', segments: [{ text: 1, start: 0, duration: 1 }] }] }
  ])('rejects malformed runtime input with LyricsValidationError', (value) => {
    expect(() => lrcCodec.stringify(value as unknown as LyricInfo)).toThrow(LyricsValidationError)
  })
})
