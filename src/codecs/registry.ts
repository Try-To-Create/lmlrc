import type { LyricInfo } from '../lyrics/types'
import { UnknownLyricsFormatError } from '../lyrics/errors'
import type { AnyLyricsCodec } from './types'

type CodecForFormat<Codecs, Format extends string> = Extract<Codecs, { readonly format: Format }>
type ParseOptions<Codec> = Codec extends AnyLyricsCodec
  ? Parameters<Codec['parse']>[1]
  : never
type StringifyOptions<Codec> = Codec extends AnyLyricsCodec
  ? Parameters<Codec['stringify']>[1]
  : never

export interface RegisterCodecOptions {
  override?: boolean
}

export class LyricsCodecRegistry<Codecs extends AnyLyricsCodec = never> {
  readonly #codecs = new Map<string, AnyLyricsCodec>()

  constructor(codecs: readonly Codecs[] = []) {
    for (const codec of codecs) {
      this.register(codec)
    }
  }

  register<Codec extends AnyLyricsCodec>(
    codec: Codec,
    options: RegisterCodecOptions = {}
  ): this {
    if (!codec.format.trim()) {
      throw new TypeError('Codec format must not be blank.')
    }
    if (this.#codecs.has(codec.format) && !options.override) {
      throw new Error(`Lyrics codec is already registered: ${codec.format}`)
    }
    this.#codecs.set(codec.format, codec)
    return this
  }

  has(format: string): boolean {
    return this.#codecs.has(format)
  }

  list(): readonly string[] {
    return [...this.#codecs.keys()]
  }

  parse<Codec extends AnyLyricsCodec>(
    format: Codec,
    text: string,
    options?: ParseOptions<Codec>
  ): LyricInfo
  parse<Format extends string>(
    format: Format,
    text: string,
    options?: ParseOptions<CodecForFormat<Codecs, Format>>
  ): LyricInfo
  parse(
    format: string | AnyLyricsCodec,
    text: string,
    options?: object
  ): LyricInfo {
    return this.getRegistered(format).parse(text, options)
  }

  stringify<Codec extends AnyLyricsCodec>(
    format: Codec,
    info: Readonly<LyricInfo>,
    options?: StringifyOptions<Codec>
  ): string
  stringify<Format extends string>(
    format: Format,
    info: Readonly<LyricInfo>,
    options?: StringifyOptions<CodecForFormat<Codecs, Format>>
  ): string
  stringify(
    format: string | AnyLyricsCodec,
    info: Readonly<LyricInfo>,
    options?: object
  ): string {
    return this.getRegistered(format).stringify(info, options)
  }

  private getRegistered(
    format: string | AnyLyricsCodec
  ): AnyLyricsCodec {
    if (typeof format === 'string') return this.get(format)
    const codec = this.get(format.format)
    if (codec !== format) {
      throw new Error(`Lyrics codec is no longer registered: ${format.format}`)
    }
    return codec
  }

  private get(format: string): AnyLyricsCodec {
    const codec = this.#codecs.get(format)
    if (!codec) {
      throw new UnknownLyricsFormatError(format)
    }
    return codec
  }
}

export function createCodecRegistry<
  const Codecs extends readonly AnyLyricsCodec[] = readonly []
>(codecs: Codecs = [] as unknown as Codecs): LyricsCodecRegistry<Codecs[number]> {
  return new LyricsCodecRegistry<Codecs[number]>(codecs)
}
