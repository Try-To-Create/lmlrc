import type { LyricInfo } from '../lyrics/types';
export interface LyricsCodec<ParseOptions extends object = Record<string, never>, StringifyOptions extends object = Record<string, never>, Format extends string = string> {
    readonly format: Format;
    parse(text: string, options?: ParseOptions): LyricInfo;
    stringify(info: Readonly<LyricInfo>, options?: StringifyOptions): string;
}
export type AnyLyricsCodec = LyricsCodec<object, object>;
//# sourceMappingURL=types.d.ts.map