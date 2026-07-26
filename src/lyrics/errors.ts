export type LyricsFormat = string

export class LyricsParseError extends Error {
  readonly format: LyricsFormat
  readonly line?: number
  readonly column?: number

  constructor(
    format: LyricsFormat,
    message: string,
    options: { line?: number; column?: number; cause?: unknown } = {}
  ) {
    super(message, { cause: options.cause })
    this.name = 'LyricsParseError'
    this.format = format
    this.line = options.line
    this.column = options.column
  }
}

export class LyricsValidationError extends Error {
  readonly line?: number

  constructor(message: string, line?: number) {
    super(message)
    this.name = 'LyricsValidationError'
    this.line = line
  }
}

export class UnknownLyricsFormatError extends Error {
  readonly format: string

  constructor(format: string) {
    super(`Unknown lyrics format: ${format}`)
    this.name = 'UnknownLyricsFormatError'
    this.format = format
  }
}
