import type { LyricInfo } from '../lyrics/types';
export interface QrcParseOptions {
    translationToleranceMs?: number;
}
export interface QrcEncryptedParseOptions extends QrcParseOptions {
    decryptionKey?: Uint8Array;
}
export interface QrcStringifyOptions {
    saveTime?: number;
    version?: number;
}
declare function stringifyQrc(info: Readonly<LyricInfo>, options?: QrcStringifyOptions): string;
declare function parseEncryptedQrc(source: string | Uint8Array, options?: QrcEncryptedParseOptions): Promise<LyricInfo>;
type QrcEncryptedInputOptions = QrcEncryptedParseOptions & {
    encrypted: true;
};
type QrcPlainInputOptions = QrcParseOptions & {
    encrypted?: false;
};
declare function parseQrc(source: string | Uint8Array, options: QrcEncryptedInputOptions): Promise<LyricInfo>;
declare function parseQrc(source: Uint8Array, options?: QrcEncryptedParseOptions): Promise<LyricInfo>;
declare function parseQrc(source: string, options?: QrcPlainInputOptions): LyricInfo;
export declare const qrcCodec: {
    format: "qrc";
    parse: typeof parseQrc;
    parseEncrypted: typeof parseEncryptedQrc;
    stringify: typeof stringifyQrc;
};
export {};
//# sourceMappingURL=qrc.d.ts.map