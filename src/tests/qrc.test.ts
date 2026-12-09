import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LyricsParseError, qrcCodec } from '../index'

// Synthetic QRC with four zero-padding bytes in the encrypted zlib payload.
const encryptedFixture = '608abc8a56f653a09440f1bac385d721dff8a3cea93ff818262ff3b28bf238547dbcfa47eba777bb2557350c231cc0b7e8b42da3e428289db14add684c8039e215f4afaa03541dacbbb7361c97429be4343fbf03a6edbf27919c392eb962988c3094356f419c9710'
const fixtureKey = Uint8Array.from({ length: 24 }, (_, index) => index)
const defaultKeyFixture = '0c8d67dd3e549974b64ed2680459f138553fe2b7cdeb268e33263ce3ef74605977e46a86d6e15cc2c6f0f870f1de0b7d71157fdbbeff4a1bcac0d664f9fd19109ade9e3fe358e93a1133733b97a0367805c4578871335a81c419a5184986374a9788acee954013bc'

describe('qrc codec', () => {
  it('round-trips XML entities and timed segments', () => {
    const info = {
      title: 'A & B',
      lines: [{
        start: 0,
        end: 1000,
        text: '<hello>',
        translation: '"你好" & 再见',
        segments: [{ text: '<hello>', start: 0, duration: 1000 }]
      }]
    }
    const xml = qrcCodec.stringify(info)
    expect(xml).toContain('&amp;')
    expect(qrcCodec.parse(xml)).toEqual(info)
  })

  it('produces deterministic output', () => {
    const info = { lines: [{ start: 0, text: 'line' }] }
    expect(qrcCodec.stringify(info)).toBe(qrcCodec.stringify(info))
    expect(qrcCodec.stringify(info)).toContain('SaveTime="0"')
  })

  it('round-trips the full repository fixture', () => {
    const path = new URL('./cases/full/磨瀬_初音未来 (初音ミク) - icicles.qrc', import.meta.url)
    const info = qrcCodec.parse(readFileSync(path, 'utf8'))
    expect(info.lines).toHaveLength(55)
    expect(info.lines.filter((line) => line.translation !== undefined)).toHaveLength(52)
    expect(info.lines.filter((line) => line.segments?.length)).toHaveLength(55)
    expect(qrcCodec.parse(qrcCodec.stringify(info))).toEqual(info)
  })

  it('rejects invalid XML', () => {
    expect(() => qrcCodec.parse('<QrcInfos>')).toThrow(LyricsParseError)
  })

  it('parses encrypted QRC as hex and binary with the same timed segments', async () => {
    const expected = {
      title: 'Fixture',
      lines: [{
        start: 100,
        end: 400,
        text: '春',
        segments: [{ text: '春', start: 100, duration: 300 }]
      }]
    }
    const options = { decryptionKey: fixtureKey }
    const binary = Buffer.from(`00${encryptedFixture}00`, 'hex').subarray(1, -1)
    await expect(qrcCodec.parse(defaultKeyFixture, { encrypted: true })).resolves.toEqual(expected)
    await expect(qrcCodec.parse(binary, options)).resolves.toEqual(expected)
    await expect(qrcCodec.parse(Buffer.from(defaultKeyFixture, 'hex'))).resolves.toEqual(expected)
    await expect(qrcCodec.parseEncrypted(defaultKeyFixture)).resolves.toEqual(expected)
    await expect(qrcCodec.parseEncrypted(encryptedFixture.toUpperCase(), options)).resolves.toEqual(expected)
    await expect(qrcCodec.parseEncrypted(binary, options)).resolves.toEqual(expected)
  })

  it('preserves unescaped timed quotation marks from QQ Music encrypted QRC', async () => {
    const quotedFixture = '510f3725b90db4783db753d64c7553432e37bbe432a6b6213c4f213f0e80a2614c992d169f2df52ffac99664fdeb437753cc030f9dfc6b799a7b8e117cb8fe83d70a0ccbb3e7025df6c298c18a063a1d0d1c9c21b09f5b8aed434cee473fbe34'
    const info = await qrcCodec.parse(quotedFixture, { encrypted: true, decryptionKey: fixtureKey })
    expect(info.lines).toEqual([{
      start: 100,
      end: 400,
      text: '"春"',
      segments: [
        { text: '"', start: 100, duration: 100 },
        { text: '春', start: 200, duration: 100 },
        { text: '"', start: 300, duration: 100 }
      ]
    }])
  })

  it('rejects an incorrect decryption key and incomplete QRC blocks', async () => {
    await expect(qrcCodec.parseEncrypted(encryptedFixture, { decryptionKey: new Uint8Array(24) }))
      .rejects.toThrow(LyricsParseError)
    await expect(qrcCodec.parseEncrypted(encryptedFixture.slice(2), { decryptionKey: fixtureKey }))
      .rejects.toThrow('complete 8-byte blocks')
  })

  it('rejects XML well-formedness violations disabled by validator defaults', () => {
    const xml = qrcCodec.stringify({ lines: [{ start: 0, text: 'line' }] })
    const invalidDocuments = [
      `${xml}<extra/>`,
      xml.replace('LyricType="1"', 'LyricType="<"'),
      xml.replace('<QrcHeadInfo', '<!-- bad -- comment --><QrcHeadInfo'),
      xml.replace('<QrcHeadInfo', 'bad]]><QrcHeadInfo')
    ]

    for (const invalid of invalidDocuments) {
      expect(() => qrcCodec.parse(invalid)).toThrow(LyricsParseError)
    }
  })
})
