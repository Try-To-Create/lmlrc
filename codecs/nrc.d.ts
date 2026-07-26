import type { LyricsCodec } from './types';
export interface NrcParseOptions {
    translationToleranceMs?: number;
}
export interface NrcStringifyOptions {
    lyricVersion?: number;
    translationVersion?: number;
}
export declare const nrcCodec: LyricsCodec<NrcParseOptions, NrcStringifyOptions, 'nrc'>;
//# sourceMappingURL=nrc.d.ts.map