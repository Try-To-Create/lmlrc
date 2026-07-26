import type { LyricInfo } from '../lyrics/types'
import { LyricsParseError } from '../lyrics/errors'
import { bindTranslation } from '../lyrics/translation'
import { validateLyricInfo } from '../lyrics/validation'
import type { LyricsCodec } from './types'
import { parseLrc, stringifyLrc } from './lrc'

export interface NrcParseOptions {
  translationToleranceMs?: number
}

export interface NrcStringifyOptions {
  lyricVersion?: number
  translationVersion?: number
}

interface NrcPayload {
  lrc?: { version?: number; lyric?: string }
  tlyric?: { version?: number; lyric?: string }
  noLyric?: boolean
}

function parsePayload(text: string): NrcPayload {
  try {
    const payload = JSON.parse(text) as NrcPayload
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new TypeError('NRC root must be an object.')
    }
    return payload
  } catch (error) {
    throw new LyricsParseError('nrc', 'Invalid NRC JSON.', { cause: error })
  }
}

function assertTolerance(toleranceMs: number): void {
  if (!Number.isFinite(toleranceMs) || toleranceMs < 0) {
    throw new LyricsParseError('nrc', 'translationToleranceMs must be non-negative.')
  }
}

function parseNrc(text: string, options: NrcParseOptions = {}): LyricInfo {
  const payload = parsePayload(text)
  const toleranceMs = options.translationToleranceMs ?? 0
  assertTolerance(toleranceMs)

  if (payload.noLyric && !payload.lrc?.lyric) return { lines: [] }
  if (typeof payload.lrc?.lyric !== 'string') {
    throw new LyricsParseError('nrc', 'NRC lrc.lyric must be a string.')
  }

  try {
    const info = parseLrc(payload.lrc.lyric)
    if (payload.tlyric?.lyric !== undefined) {
      if (typeof payload.tlyric.lyric !== 'string') {
        throw new LyricsParseError('nrc', 'NRC tlyric.lyric must be a string.')
      }
      const translation = parseLrc(payload.tlyric.lyric)
      info.lines = bindTranslation(info.lines, translation.lines, toleranceMs)
    }
    return info
  } catch (error) {
    if (error instanceof LyricsParseError && error.format === 'nrc') throw error
    throw new LyricsParseError('nrc', 'Invalid embedded LRC data.', { cause: error })
  }
}

function stringifyNrc(info: Readonly<LyricInfo>, options: NrcStringifyOptions = {}): string {
  validateLyricInfo(info)
  const lyricVersion = options.lyricVersion ?? 1
  const translationVersion = options.translationVersion ?? 1
  if (!Number.isInteger(lyricVersion) || !Number.isInteger(translationVersion)) {
    throw new TypeError('NRC versions must be integers.')
  }

  const lyricInfo: LyricInfo = {
    title: info.title,
    artist: info.artist,
    album: info.album,
    offset: info.offset,
    lines: info.lines.map((line) => ({ start: line.start, end: line.end, text: line.text }))
  }
  const translationLines = info.lines
    .filter((line) => line.translation !== undefined)
    .map((line) => ({ start: line.start, end: line.end, text: line.translation ?? '' }))

  const payload: Record<string, unknown> = {
    code: 200,
    sgc: false,
    sfy: false,
    qfy: false,
    klyric: { version: 0, lyric: '' },
    lrc: { version: lyricVersion, lyric: stringifyLrc(lyricInfo) }
  }
  if (translationLines.length) {
    payload.tlyric = {
      version: translationVersion,
      lyric: stringifyLrc({ lines: translationLines })
    }
  }
  return JSON.stringify(payload)
}

export const nrcCodec: LyricsCodec<NrcParseOptions, NrcStringifyOptions, 'nrc'> = {
  format: 'nrc',
  parse: parseNrc,
  stringify: stringifyNrc
}
