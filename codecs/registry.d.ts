import type { LyricInfo } from '../lyrics/types';
import type { AnyLyricsCodec } from './types';
type CodecForFormat<Codecs, Format extends string> = Extract<Codecs, {
    readonly format: Format;
}>;
type ParseOptions<Codec> = Codec extends AnyLyricsCodec ? Parameters<Codec['parse']>[1] : never;
type StringifyOptions<Codec> = Codec extends AnyLyricsCodec ? Parameters<Codec['stringify']>[1] : never;
export interface RegisterCodecOptions {
    override?: boolean;
}
export declare class LyricsCodecRegistry<Codecs extends AnyLyricsCodec = never> {
    #private;
    constructor(codecs?: readonly Codecs[]);
    register<Codec extends AnyLyricsCodec>(codec: Codec, options?: RegisterCodecOptions): this;
    has(format: string): boolean;
    list(): readonly string[];
    parse<Codec extends AnyLyricsCodec>(format: Codec, text: string, options?: ParseOptions<Codec>): LyricInfo;
    parse<Format extends string>(format: Format, text: string, options?: ParseOptions<CodecForFormat<Codecs, Format>>): LyricInfo;
    stringify<Codec extends AnyLyricsCodec>(format: Codec, info: Readonly<LyricInfo>, options?: StringifyOptions<Codec>): string;
    stringify<Format extends string>(format: Format, info: Readonly<LyricInfo>, options?: StringifyOptions<CodecForFormat<Codecs, Format>>): string;
    private getRegistered;
    private get;
}
export declare function createCodecRegistry<const Codecs extends readonly AnyLyricsCodec[] = readonly []>(codecs?: Codecs): LyricsCodecRegistry<Codecs[number]>;
export {};
//# sourceMappingURL=registry.d.ts.map