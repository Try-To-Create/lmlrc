import type { LyricInfo, LyricLine } from '../lyrics/types'
import { LyricsParseError } from '../lyrics/errors'
import { validateLyricInfo } from '../lyrics/validation'
import type { LyricsCodec } from './types'
import { formatLrcTimestamp, parseLrcTimestamp } from './internal/lrc-timestamp'
import { isCommentOrBlank, sourceLines } from './internal/text'

const metadataPattern = /^\[(ti(?:tle)?|ar(?:tist)?|al(?:bum)?|offset|by|ta|ve(?:rsion)?|tv):(.*)\]$/i
const timestampPattern = /\[(\d+):(\d{1,2})\.(\d{2,3})\]/g

function setMetadata(info: LyricInfo, name: string, value: string, line: number): void {
  switch (name.toLowerCase()) {
    case 'ti':
    case 'title':
      info.title = value
      break
    case 'ar':
    case 'artist':
      info.artist = value
      break
    case 'al':
    case 'album':
      info.album = value
      break
    case 'offset': {
      const offset = Number(value)
      if (!Number.isFinite(offset)) {
        throw new LyricsParseError('lrc', 'Invalid offset.', { line })
      }
      info.offset = offset
      break
    }
    // Source credits and provider versions are intentionally ignored.
  }
}

function addLineEnds(lines: LyricLine[]): void {
  for (let index = 0; index < lines.length - 1; index += 1) {
    if (lines[index].end === undefined && lines[index + 1].start >= lines[index].start) {
      lines[index].end = lines[index + 1].start
    }
  }
}

export function parseLrc(text: string): LyricInfo {
  const info: LyricInfo = { lines: [] }
  let previousLines: LyricLine[] = []

  sourceLines(text).forEach((source, index) => {
    const lineNumber = index + 1
    const line = source.trim()
    if (isCommentOrBlank(line)) return

    const metadata = line.match(metadataPattern)
    if (metadata) {
      setMetadata(info, metadata[1], metadata[2], lineNumber)
      previousLines = []
      return
    }

    const translation = line.match(/^\{(.*)\}$/)
    if (translation) {
      if (!previousLines.length) {
        throw new LyricsParseError('lrc', 'Translation has no preceding lyric line.', { line: lineNumber })
      }
      for (const previousLine of previousLines) previousLine.translation = translation[1]
      return
    }

    timestampPattern.lastIndex = 0
    const matches = [...line.matchAll(timestampPattern)]
    if (matches.length) {
      const prefixLength = matches.reduce((length, match) => length + match[0].length, 0)
      const prefix = line.slice(0, prefixLength)
      if (matches.map((match) => match[0]).join('') !== prefix) {
        throw new LyricsParseError('lrc', 'Timestamp tags must appear at the start of the line.', { line: lineNumber })
      }
      const lyricText = line.slice(prefixLength)
      previousLines = matches.map((match) => {
        const lyricLine: LyricLine = {
          start: parseLrcTimestamp(match[1], match[2], match[3], lineNumber),
          text: lyricText
        }
        info.lines.push(lyricLine)
        return lyricLine
      })
      return
    }

    if (/^\[\d/.test(line)) {
      throw new LyricsParseError('lrc', 'Invalid timestamp.', { line: lineNumber })
    }

    // Unknown extension tags and unsynchronized lines are ignored.
    previousLines = []
  })

  addLineEnds(info.lines)
  return info
}

function metadataLines(info: Readonly<LyricInfo>): string[] {
  const lines: string[] = []
  if (info.title !== undefined) lines.push(`[ti:${info.title}]`)
  if (info.artist !== undefined) lines.push(`[ar:${info.artist}]`)
  if (info.album !== undefined) lines.push(`[al:${info.album}]`)
  if (info.offset !== undefined) lines.push(`[offset:${info.offset}]`)
  return lines
}

export function stringifyLrc(info: Readonly<LyricInfo>): string {
  validateLyricInfo(info)
  const output = metadataLines(info)
  for (const line of info.lines) {
    output.push(`${formatLrcTimestamp(line.start)}${line.text}`)
    if (line.translation !== undefined) output.push(`{${line.translation}}`)
  }
  return output.join('\n')
}

export const lrcCodec: LyricsCodec<Record<string, never>, Record<string, never>, 'lrc'> = {
  format: 'lrc',
  parse: parseLrc,
  stringify: stringifyLrc
}
