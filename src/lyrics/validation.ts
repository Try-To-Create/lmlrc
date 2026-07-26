import { LyricsValidationError } from './errors'
import type { LyricInfo } from './types'

function assertTime(value: number, name: string, line?: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new LyricsValidationError(`${name} must be a non-negative safe integer.`, line)
  }
}

export function validateLyricInfo(info: Readonly<LyricInfo>): void {
  if (typeof info !== 'object' || info === null || Array.isArray(info)) {
    throw new LyricsValidationError('Lyric info must be an object.')
  }
  if (!Array.isArray(info.lines)) {
    throw new LyricsValidationError('lines must be an array.')
  }
  for (const name of ['title', 'artist', 'album'] as const) {
    if (info[name] !== undefined && typeof info[name] !== 'string') {
      throw new LyricsValidationError(`${name} must be a string.`)
    }
  }
  if (info.offset !== undefined && !Number.isFinite(info.offset)) {
    throw new LyricsValidationError('offset must be a finite number.')
  }

  info.lines.forEach((line, index) => {
    const lineNumber = index + 1
    if (typeof line !== 'object' || line === null || Array.isArray(line)) {
      throw new LyricsValidationError('Line must be an object.', lineNumber)
    }
    assertTime(line.start, 'Line start', lineNumber)
    if (line.end !== undefined) {
      assertTime(line.end, 'Line end', lineNumber)
      if (line.end < line.start) {
        throw new LyricsValidationError('Line end must not precede line start.', lineNumber)
      }
    }
    if (typeof line.text !== 'string') {
      throw new LyricsValidationError('Line text must be a string.', lineNumber)
    }
    if (line.translation !== undefined && typeof line.translation !== 'string') {
      throw new LyricsValidationError('Line translation must be a string.', lineNumber)
    }
    if (line.segments !== undefined) {
      if (!Array.isArray(line.segments)) {
        throw new LyricsValidationError('Line segments must be an array.', lineNumber)
      }
      let previousStart = line.start
      for (const segment of line.segments) {
        if (typeof segment !== 'object' || segment === null || Array.isArray(segment)) {
          throw new LyricsValidationError('Segment must be an object.', lineNumber)
        }
        if (typeof segment.text !== 'string') {
          throw new LyricsValidationError('Segment text must be a string.', lineNumber)
        }
        assertTime(segment.start, 'Segment start', lineNumber)
        assertTime(segment.duration, 'Segment duration', lineNumber)
        if (segment.start < previousStart) {
          throw new LyricsValidationError('Segments must be ordered by start time.', lineNumber)
        }
        previousStart = segment.start
      }
      if (line.segments.map((segment) => segment.text).join('') !== line.text) {
        throw new LyricsValidationError('Segment text must concatenate to the line text.', lineNumber)
      }
    }
  })
}
