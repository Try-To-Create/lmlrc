import type { LyricInfo } from '../lyrics/types';
import type { LyricsCodec } from './types';
export declare function parseLrc(text: string): LyricInfo;
export declare function stringifyLrc(info: Readonly<LyricInfo>): string;
export declare const lrcCodec: LyricsCodec<Record<string, never>, Record<string, never>, 'lrc'>;
//# sourceMappingURL=lrc.d.ts.map