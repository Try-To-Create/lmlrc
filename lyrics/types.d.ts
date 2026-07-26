export interface LyricSegment {
    text: string;
    start: number;
    duration: number;
}
export interface LyricLine {
    start: number;
    end?: number;
    text: string;
    translation?: string;
    segments?: LyricSegment[];
}
export interface LyricInfo {
    title?: string;
    artist?: string;
    album?: string;
    offset?: number;
    lines: LyricLine[];
}
//# sourceMappingURL=types.d.ts.map