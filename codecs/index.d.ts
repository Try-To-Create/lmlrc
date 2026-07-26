export * from './types';
export * from './registry';
export { lrcCodec } from './lrc';
export { lmlrcCodec } from './lmlrc';
export { nrcCodec } from './nrc';
export { qrcCodec } from './qrc';
export declare const builtInCodecs: readonly [import("./types").LyricsCodec<Record<string, never>, Record<string, never>, "lrc">, import("./types").LyricsCodec<import("./lmlrc").LmlrcOptions, import("./lmlrc").LmlrcOptions, "lmlrc">, import("./types").LyricsCodec<import("./nrc").NrcParseOptions, import("./nrc").NrcStringifyOptions, "nrc">, import("./types").LyricsCodec<import("./qrc").QrcParseOptions, import("./qrc").QrcStringifyOptions, "qrc">];
//# sourceMappingURL=index.d.ts.map