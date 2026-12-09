export * from './types'
export * from './registry'
export { lrcCodec } from './lrc'
export { lmlrcCodec } from './lmlrc'
export { nrcCodec } from './nrc'
export { qrcCodec } from './qrc'
export type { QrcEncryptedParseOptions } from './qrc'

import { lrcCodec } from './lrc'
import { lmlrcCodec } from './lmlrc'
import { nrcCodec } from './nrc'
import { qrcCodec } from './qrc'

export const builtInCodecs = [lrcCodec, lmlrcCodec, nrcCodec, qrcCodec] as const
