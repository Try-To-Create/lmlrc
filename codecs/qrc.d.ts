import type { LyricsCodec } from './types';
export interface QrcParseOptions {
    translationToleranceMs?: number;
}
export interface QrcStringifyOptions {
    saveTime?: number;
    version?: number;
}
export declare const qrcCodec: LyricsCodec<QrcParseOptions, QrcStringifyOptions, 'qrc'>;
//# sourceMappingURL=qrc.d.ts.map