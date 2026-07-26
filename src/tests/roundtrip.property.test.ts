import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  lmlrcCodec,
  lrcCodec,
  nrcCodec,
  qrcCodec,
  type LyricInfo,
  type LyricLine
} from '../index'

const seed = 20_260_726
const runs = 100
const textAlphabet = [
  ...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  '&', '"', "'", '[', ']', '/', '#', ':', ',', '.', '-', '_',
  '你', '好', '世', '界', '初', '音', '未', '来', '磨', '瀬', '♪', '😀'
]
const character = fc.constantFrom(...textAlphabet)
const text = fc.string({ unit: character, maxLength: 16 })
const nonEmptyText = fc.string({ unit: character, minLength: 1, maxLength: 8 })

const metadata = fc.record({
  title: fc.option(text, { nil: undefined }),
  artist: fc.option(text, { nil: undefined }),
  album: fc.option(text, { nil: undefined }),
  offset: fc.option(fc.integer({ min: -10_000, max: 10_000 }), { nil: undefined })
}).map(({ title, artist, album, offset }) => {
  const result: Omit<LyricInfo, 'lines'> = {}
  if (title !== undefined) result.title = title
  if (artist !== undefined) result.artist = artist
  if (album !== undefined) result.album = album
  if (offset !== undefined) result.offset = offset
  return result
})

const translation = fc.option(text, { nil: undefined })

const lineInfo = fc.record({
  initialStart: fc.integer({ min: 0, max: 60_000 }),
  lines: fc.array(fc.record({
    gap: fc.integer({ min: 1, max: 5_000 }),
    text,
    translation
  }), { maxLength: 10 })
}).map(({ initialStart, lines }) => {
  let start = initialStart
  const result: LyricLine[] = lines.map((item) => {
    const line: LyricLine = { start, text: item.text }
    if (item.translation !== undefined) line.translation = item.translation
    start += item.gap
    return line
  })
  for (let index = 0; index < result.length - 1; index += 1) {
    result[index].end = result[index + 1].start
  }
  return result
})

const lineTimedSegments = fc.array(fc.record({
  text: nonEmptyText,
  duration: fc.integer({ min: 1, max: 2_000 }),
  gap: fc.integer({ min: 0, max: 200 })
}), { minLength: 1, maxLength: 6 })

const timedInfo = fc.record({
  initialStart: fc.integer({ min: 0, max: 60_000 }),
  lines: fc.array(fc.record({
    gap: fc.integer({ min: 0, max: 2_000 }),
    segments: lineTimedSegments,
    translation
  }), { maxLength: 8 })
}).map(({ initialStart, lines }) => {
  let lineStart = initialStart
  return lines.map((item): LyricLine => {
    lineStart += item.gap
    let segmentStart = lineStart
    const segments = item.segments.map((item) => {
      segmentStart += item.gap
      const segment = { text: item.text, start: segmentStart, duration: item.duration }
      segmentStart += item.duration
      return segment
    })
    const line: LyricLine = {
      start: lineStart,
      end: segmentStart,
      text: segments.map((segment) => segment.text).join(''),
      segments
    }
    if (item.translation !== undefined) line.translation = item.translation
    lineStart = segmentStart
    return line
  })
})

const lineTimedInfo = fc.tuple(metadata, lineInfo)
  .map(([metadata, lines]): LyricInfo => ({ ...metadata, lines }))
const segmentedTimedInfo = fc.tuple(metadata, timedInfo)
  .map(([metadata, lines]): LyricInfo => ({ ...metadata, lines }))

function assertRoundTrip(
  arbitrary: fc.Arbitrary<LyricInfo>,
  roundTrip: (info: LyricInfo) => LyricInfo
): void {
  fc.assert(fc.property(arbitrary, (info) => {
    expect(roundTrip(info)).toEqual(info)
  }), { seed, numRuns: runs })
}

describe('codec round-trip properties', () => {
  it('preserves generated LRC models', () => {
    assertRoundTrip(lineTimedInfo, (info) => lrcCodec.parse(lrcCodec.stringify(info)))
  })

  it('preserves generated LMLRC models', () => {
    assertRoundTrip(segmentedTimedInfo, (info) => lmlrcCodec.parse(lmlrcCodec.stringify(info)))
  })

  it('preserves generated NRC models', () => {
    assertRoundTrip(lineTimedInfo, (info) => nrcCodec.parse(nrcCodec.stringify(info)))
  })

  it('preserves generated QRC models', () => {
    assertRoundTrip(segmentedTimedInfo, (info) => qrcCodec.parse(qrcCodec.stringify(info)))
  })
})
