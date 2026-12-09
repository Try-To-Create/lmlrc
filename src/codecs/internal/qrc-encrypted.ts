import { LyricsParseError } from '../../lyrics/errors'
import { decryptQrcBlocks } from './qrc-des'

// Public format key shared by QQ Music's encrypted lyric payloads.
const defaultQrcKey = new TextEncoder().encode('!@#)(*$%123ZXC!@!@#)(NHL')

function readCiphertext(input: string | Uint8Array): Uint8Array {
  if (typeof input !== 'string') return input

  const hex = input.trim()
  if (hex.length % 2 !== 0 || !/^[\da-f]+$/i.test(hex)) {
    throw new LyricsParseError('qrc', 'Expected hexadecimal QRC ciphertext.')
  }
  const bytes = new Uint8Array(hex.length / 2)
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
  }
  return bytes
}

function inflate(bytes: ArrayBuffer): Promise<ArrayBuffer> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Response(stream).arrayBuffer()
}

async function inflateQrc(compressed: Uint8Array): Promise<ArrayBuffer> {
  try {
    return await inflate(compressed.slice().buffer)
  } catch (error) {
    // Some runtimes reject bytes after the zlib stream, including QRC block padding.
    const lastByte = compressed[compressed.length - 1]
    if (lastByte >= 1 && lastByte <= 8 && compressed.slice(-lastByte).every((byte) => byte === lastByte)) {
      return await inflate(compressed.slice(0, -lastByte).buffer)
    }
    for (let padding = 1; padding < 8 && compressed[compressed.length - padding] === 0; padding++) {
      try {
        return await inflate(compressed.slice(0, -padding).buffer)
      } catch {
        // A valid zlib checksum can also end in zero bytes.
      }
    }
    throw error
  }
}

export async function decryptQrc(input: string | Uint8Array, key: Uint8Array = defaultQrcKey): Promise<string> {
  if (key?.byteLength !== 24) {
    throw new LyricsParseError('qrc', 'Encrypted QRC requires a 24-byte decryption key.')
  }
  const ciphertext = readCiphertext(input)
  if (ciphertext.byteLength === 0 || ciphertext.byteLength % 8 !== 0) {
    throw new LyricsParseError('qrc', 'QRC ciphertext must contain complete 8-byte blocks.')
  }

  try {
    const compressed = decryptQrcBlocks(ciphertext, key)
    const xml = await inflateQrc(compressed)
    return new TextDecoder('utf-8', { fatal: true }).decode(xml)
  } catch (error) {
    throw new LyricsParseError('qrc', 'Unable to decrypt QRC lyrics.', { cause: error })
  }
}
