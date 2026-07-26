import type { LyricInfo, LyricLine, LyricSegment } from '../lyrics/types'
import { LyricsParseError } from '../lyrics/errors'
import { validateLyricInfo } from '../lyrics/validation'
import type { LyricsCodec } from './types'
import { isCommentOrBlank, sourceLines } from './internal/text'

export interface LmlrcOptions {
  format?: 'text' | 'json'
}

const metadataPattern = /^\[(ti(?:tle)?|ar(?:tist)?|al(?:bum)?|offset|by|ta|ve(?:rsion)?|tv)\](.*)$/i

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
      if (!Number.isFinite(offset)) throw new LyricsParseError('lmlrc', 'Invalid offset.', { line })
      info.offset = offset
      break
    }
    // Source credits and provider versions are intentionally ignored.
  }
}

function parseSegments(specification: string, line: LyricLine, lineNumber: number): LyricSegment[] {
  const characters = Array.from(line.text)
  const segments: LyricSegment[] = []
  let characterIndex = 0
  let nextStart = line.start

  for (const token of specification.split(',')) {
    const match = token.match(/^(?:(\d+)\+)?(\d+)(?:\/(\d+))?$/)
    if (!match) throw new LyricsParseError('lmlrc', 'Invalid segment timing.', { line: lineNumber })
    const length = Number(match[3] ?? 1)
    if (length < 1 || characterIndex + length > characters.length) {
      throw new LyricsParseError('lmlrc', 'Segment length exceeds lyric text.', { line: lineNumber })
    }
    const start = match[1] === undefined ? nextStart : line.start + Number(match[1])
    const duration = Number(match[2])
    segments.push({ text: characters.slice(characterIndex, characterIndex + length).join(''), start, duration })
    characterIndex += length
    nextStart = start + duration
  }

  if (characterIndex !== characters.length) {
    throw new LyricsParseError('lmlrc', 'Segment lengths do not cover the lyric text.', { line: lineNumber })
  }
  return segments
}

function parseText(text: string): LyricInfo {
  const info: LyricInfo = { lines: [] }
  let previousLine: LyricLine | undefined

  sourceLines(text).forEach((source, index) => {
    const lineNumber = index + 1
    const sourceLine = source.trim()
    if (isCommentOrBlank(sourceLine)) return

    const metadata = sourceLine.match(metadataPattern)
    if (metadata) {
      setMetadata(info, metadata[1], metadata[2], lineNumber)
      return
    }

    const timed = sourceLine.match(/^\[(?:(\d+),)?(\d+)\](.*)$/)
    if (!timed) {
      if (/^\[\d/.test(sourceLine)) {
        throw new LyricsParseError('lmlrc', 'Invalid line timing.', { line: lineNumber })
      }
      return
    }

    const start = timed[1] === undefined ? previousLine?.end ?? 0 : Number(timed[1])
    const duration = Number(timed[2])
    let content = timed[3]
    let segmentSpecification: string | undefined
    let translation: string | undefined

    const segmentMatch = content.match(/<([^<>]*)>$/)
    if (segmentMatch) {
      segmentSpecification = segmentMatch[1]
      content = content.slice(0, -segmentMatch[0].length)
    }
    const translationMatch = content.match(/\{([^{}]*)\}$/)
    if (translationMatch) {
      translation = translationMatch[1]
      content = content.slice(0, -translationMatch[0].length)
    }

    const lyricLine: LyricLine = { start, end: start + duration, text: content }
    if (translation !== undefined) lyricLine.translation = translation
    if (segmentSpecification !== undefined) {
      lyricLine.segments = parseSegments(segmentSpecification, lyricLine, lineNumber)
    }
    info.lines.push(lyricLine)
    previousLine = lyricLine
  })

  return info
}

function parseJson(text: string): LyricInfo {
  try {
    const info = JSON.parse(text) as LyricInfo
    validateLyricInfo(info)
    return structuredClone(info)
  } catch (error) {
    if (error instanceof LyricsParseError) throw error
    throw new LyricsParseError('lmlrc', 'Invalid LMLRC JSON.', { cause: error })
  }
}

function lineDuration(info: Readonly<LyricInfo>, index: number): number {
  const line = info.lines[index]
  if (line.end !== undefined) return line.end - line.start
  const nextLine = info.lines[index + 1]
  return nextLine ? Math.max(0, nextLine.start - line.start) : 1000
}

function stringifySegments(line: Readonly<LyricLine>): string {
  if (!line.segments) return ''
  let expectedStart = line.start
  return `<${line.segments.map((segment) => {
    const offset = segment.start === expectedStart ? '' : `${segment.start - line.start}+`
    expectedStart = segment.start + segment.duration
    const length = Array.from(segment.text).length
    return `${offset}${segment.duration}${length > 1 ? `/${length}` : ''}`
  }).join(',')}>`
}

function stringifyText(info: Readonly<LyricInfo>): string {
  validateLyricInfo(info)
  const output: string[] = []
  if (info.title !== undefined) output.push(`[ti]${info.title}`)
  if (info.artist !== undefined) output.push(`[ar]${info.artist}`)
  if (info.album !== undefined) output.push(`[al]${info.album}`)
  if (info.offset !== undefined) output.push(`[offset]${info.offset}`)

  info.lines.forEach((line, index) => {
    const previous = info.lines[index - 1]
    const duration = lineDuration(info, index)
    const timing = (index === 0 && line.start === 0) || previous?.end === line.start
      ? `[${duration}]`
      : `[${line.start},${duration}]`
    const translation = line.translation === undefined ? '' : `{${line.translation}}`
    output.push(`${timing}${line.text}${translation}${stringifySegments(line)}`)
  })
  return output.join('\n')
}

export const lmlrcCodec: LyricsCodec<LmlrcOptions, LmlrcOptions, 'lmlrc'> = {
  format: 'lmlrc',
  parse(text, options = {}) {
    return options.format === 'json' ? parseJson(text) : parseText(text)
  },
  stringify(info, options = {}) {
    validateLyricInfo(info)
    return options.format === 'json' ? JSON.stringify(info) : stringifyText(info)
  }
}
