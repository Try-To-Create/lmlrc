export type LyricsFormat = string;
export declare class LyricsParseError extends Error {
    readonly format: LyricsFormat;
    readonly line?: number;
    readonly column?: number;
    constructor(format: LyricsFormat, message: string, options?: {
        line?: number;
        column?: number;
        cause?: unknown;
    });
}
export declare class LyricsValidationError extends Error {
    readonly line?: number;
    constructor(message: string, line?: number);
}
export declare class UnknownLyricsFormatError extends Error {
    readonly format: string;
    constructor(format: string);
}
//# sourceMappingURL=errors.d.ts.map