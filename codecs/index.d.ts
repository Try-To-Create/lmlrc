export * from './types';
export * from './registry';
export { lrcCodec } from './lrc';
export { lmlrcCodec } from './lmlrc';
export { nrcCodec } from './nrc';
export { qrcCodec } from './qrc';
export type { QrcEncryptedParseOptions } from './qrc';
export declare const builtInCodecs: readonly [import("./types").LyricsCodec<Record<string, never>, Record<string, never>, "lrc">, import("./types").LyricsCodec<import("./lmlrc").LmlrcOptions, import("./lmlrc").LmlrcOptions, "lmlrc">, import("./types").LyricsCodec<import("./nrc").NrcParseOptions, import("./nrc").NrcStringifyOptions, "nrc">, {
    format: "qrc";
    parse: {
        (source: string | Uint8Array, options: import("./qrc").QrcEncryptedParseOptions & {
            encrypted: true;
        }): Promise<import("..").LyricInfo>;
        (source: Uint8Array, options?: import("./qrc").QrcEncryptedParseOptions): Promise<import("..").LyricInfo>;
        (source: string, options?: import("./qrc").QrcParseOptions & {
            encrypted?: false;
        }): import("..").LyricInfo;
    };
    parseEncrypted: (source: string | Uint8Array, options?: import("./qrc").QrcEncryptedParseOptions) => Promise<import("..").LyricInfo>;
    stringify: (info: Readonly<import("..").LyricInfo>, options?: import("./qrc").QrcStringifyOptions) => string;
}];
//# sourceMappingURL=index.d.ts.map