import XMLBuilder from 'fast-xml-builder'
import { XMLParser } from 'fast-xml-parser'
import { SyntaxValidator } from 'fast-xml-validator'
import type { LyricInfo, LyricLine, LyricSegment } from '../lyrics/types'
import { LyricsParseError } from '../lyrics/errors'
import { bindTranslation } from '../lyrics/translation'
import { validateLyricInfo } from '../lyrics/validation'
import type { LyricsCodec } from './types'
import { formatLrcTimestamp } from './internal/lrc-timestamp'
import { decryptQrc } from './internal/qrc-encrypted'
import { isCommentOrBlank, sourceLines } from './internal/text'
import { parseLrc } from './lrc'

export interface QrcParseOptions {
  translationToleranceMs?: number
}

export interface QrcEncryptedParseOptions extends QrcParseOptions {
  decryptionKey?: Uint8Array
}

export interface QrcStringifyOptions {
  saveTime?: number
  version?: number
}

const qrcMetadataPattern = /^\[(ti(?:tle)?|ar(?:tist)?|al(?:bum)?|offset|by|ta|ve(?:rsion)?|tv):(.*)\]$/i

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
      if (!Number.isFinite(offset)) throw new LyricsParseError('qrc', 'Invalid offset.', { line })
      info.offset = offset
      break
    }
    // Source credits and provider versions are intentionally ignored.
  }
}

function parseQrcLine(content: string, start: number, duration: number, lineNumber: number): LyricLine {
  const segments: LyricSegment[] = []
  const pattern = /(.+?)\((\d+),(\d+)\)/g
  let cursor = 0

  for (const match of content.matchAll(pattern)) {
    if (match.index !== cursor) {
      throw new LyricsParseError('qrc', 'Invalid segment timing.', { line: lineNumber })
    }
    segments.push({ text: match[1], start: Number(match[2]), duration: Number(match[3]) })
    cursor += match[0].length
  }
  if (!segments.length || cursor !== content.length) {
    throw new LyricsParseError('qrc', 'QRC line must contain timed segments.', { line: lineNumber })
  }
  return {
    start,
    end: start + duration,
    text: segments.map((segment) => segment.text).join(''),
    segments
  }
}

function parseContent(content: string): LyricInfo {
  const info: LyricInfo = { lines: [] }
  sourceLines(content).forEach((source, index) => {
    const lineNumber = index + 1
    const line = source.trim()
    if (isCommentOrBlank(line)) return

    const metadata = line.match(qrcMetadataPattern)
    if (metadata) {
      setMetadata(info, metadata[1], metadata[2], lineNumber)
      return
    }
    const timed = line.match(/^\[(\d+),(\d+)\](.*)$/)
    if (timed) {
      info.lines.push(parseQrcLine(timed[3], Number(timed[1]), Number(timed[2]), lineNumber))
      return
    }
    if (/^\[\d/.test(line)) {
      throw new LyricsParseError('qrc', 'Invalid QRC line timing.', { line: lineNumber })
    }
  })
  return info
}

function lyricNode(document: any): any {
  return document?.QrcInfos?.LyricInfo?.Lyric_1
}

function parseQrcXml(text: string, options: QrcParseOptions = {}): LyricInfo {
  let validation: ReturnType<typeof SyntaxValidator.validate>
  try {
    validation = SyntaxValidator.validate(text, {
      multipleRoots: false,
      invalidCharSequence: {
        attrLt: true,
        comment: true,
        tagValue: true
      }
    })
  } catch (error) {
    const validationError = error as Error & { line?: number; col?: number }
    throw new LyricsParseError('qrc', validationError.message, {
      line: validationError.line,
      column: validationError.col,
      cause: error
    })
  }
  if (validation !== true) {
    throw new LyricsParseError('qrc', validation.err.msg, {
      line: validation.err.line,
      column: validation.err.col
    })
  }

  try {
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' })
    const node = lyricNode(parser.parse(text))
    const content = node?.['@_LyricContent']
    if (typeof content !== 'string') {
      throw new LyricsParseError('qrc', 'QRC LyricContent attribute is missing.')
    }
    const toleranceMs = options.translationToleranceMs ?? 0
    if (!Number.isFinite(toleranceMs) || toleranceMs < 0) {
      throw new LyricsParseError('qrc', 'translationToleranceMs must be non-negative.')
    }

    const info = parseContent(content)
    const translationContent = node?.['@_TranslationContent']
    if (typeof translationContent === 'string' && translationContent.trim()) {
      const lrcTranslation = sourceLines(translationContent)
        .map((line) => line.replace(/^\{([^}]*)\}/, '[$1]'))
        .join('\n')
      let translation: LyricInfo
      try {
        translation = parseLrc(lrcTranslation)
      } catch (error) {
        throw new LyricsParseError('qrc', 'Invalid QRC translation content.', { cause: error })
      }
      info.lines = bindTranslation(info.lines, translation.lines, toleranceMs)
    }
    return info
  } catch (error) {
    if (error instanceof LyricsParseError) throw error
    throw new LyricsParseError('qrc', 'Unable to parse QRC XML.', { cause: error })
  }
}

function metadataLines(info: Readonly<LyricInfo>): string[] {
  const lines: string[] = []
  if (info.title !== undefined) lines.push(`[ti:${info.title}]`)
  if (info.artist !== undefined) lines.push(`[ar:${info.artist}]`)
  if (info.album !== undefined) lines.push(`[al:${info.album}]`)
  if (info.offset !== undefined) lines.push(`[offset:${info.offset}]`)
  return lines
}

function stringifyContent(info: Readonly<LyricInfo>): string {
  const output = metadataLines(info)
  for (const line of info.lines) {
    const duration = line.end === undefined ? 1000 : line.end - line.start
    const segments = line.segments ?? [{ text: line.text, start: line.start, duration }]
    output.push(
      `[${line.start},${duration}]${segments
        .map((segment) => `${segment.text}(${segment.start},${segment.duration})`)
        .join('')}`
    )
  }
  return output.join('\n')
}

function stringifyTranslation(info: Readonly<LyricInfo>): string | undefined {
  const translations = info.lines
    .filter((line) => line.translation !== undefined)
    .map((line) => `${formatLrcTimestamp(line.start)}${line.translation ?? ''}`.replace('[', '{').replace(']', '}'))
  return translations.length ? translations.join('\n') : undefined
}

function stringifyQrc(info: Readonly<LyricInfo>, options: QrcStringifyOptions = {}): string {
  validateLyricInfo(info)
  const saveTime = options.saveTime ?? 0
  const version = options.version ?? 100
  if (!Number.isInteger(saveTime) || !Number.isInteger(version)) {
    throw new TypeError('QRC saveTime and version must be integers.')
  }

  const lyricAttributes: Record<string, unknown> = {
    '@_LyricType': '1',
    '@_LyricContent': stringifyContent(info)
  }
  const translation = stringifyTranslation(info)
  if (translation !== undefined) lyricAttributes['@_TranslationContent'] = translation

  const document = {
    '?xml': { '@_version': '1.0', '@_encoding': 'utf-8' },
    QrcInfos: {
      QrcHeadInfo: { '@_SaveTime': String(saveTime), '@_Version': String(version) },
      LyricInfo: {
        '@_LyricCount': '1',
        Lyric_1: lyricAttributes
      }
    }
  }
  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    format: true,
    indentBy: '  ',
    suppressEmptyNode: true
  })
  return builder.build(document).trimEnd()
}

function escapeEncryptedLyricQuotes(xml: string): string {
  // QQ Music can write a timed double quote directly in the LyricContent attribute.
  return xml.replace(
    /(<Lyric_1\b[^>]*?\bLyricContent\s*=\s*")([\s\S]*?)"(?=\s*(?:TranslationContent\s*=|\/?>))/,
    (_attribute: string, opening: string, content: string) => {
      const escaped = content.replace(/^\s*\[\d+,\d+\].*$/gm, (line) =>
        line.replace(/"(?=\(\d+,\d+\))/g, '&quot;')
      )
      return opening + escaped + '"'
    }
  )
}

async function parseEncryptedQrc(
  source: string | Uint8Array,
  options: QrcEncryptedParseOptions = {}
): Promise<LyricInfo> {
  const xml = await decryptQrc(source, options.decryptionKey)
  return parseQrcXml(escapeEncryptedLyricQuotes(xml), options)
}

type QrcEncryptedInputOptions = QrcEncryptedParseOptions & { encrypted: true }
type QrcPlainInputOptions = QrcParseOptions & { encrypted?: false }

function parseQrc(source: string | Uint8Array, options: QrcEncryptedInputOptions): Promise<LyricInfo>
function parseQrc(source: Uint8Array, options?: QrcEncryptedParseOptions): Promise<LyricInfo>
function parseQrc(source: string, options?: QrcPlainInputOptions): LyricInfo
function parseQrc(
  source: string | Uint8Array,
  options: QrcEncryptedParseOptions & { encrypted?: boolean } = {}
): LyricInfo | Promise<LyricInfo> {
  if (typeof source !== 'string' || options.encrypted) {
    return parseEncryptedQrc(source, options)
  }
  return parseQrcXml(source, options)
}

export const qrcCodec = {
  format: 'qrc',
  parse: parseQrc,
  parseEncrypted: parseEncryptedQrc,
  stringify: stringifyQrc
} satisfies LyricsCodec<QrcParseOptions, QrcStringifyOptions, 'qrc'> & {
  parseEncrypted: typeof parseEncryptedQrc
}
