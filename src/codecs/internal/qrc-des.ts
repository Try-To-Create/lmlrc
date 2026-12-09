// QQ Music's QRC uses a DES variant with different permutations, key bit
// ordering and S-box entries. See the AMLL EQRC reference implementation.
const initialPermutation = [
  34, 42, 50, 58, 2, 10, 18, 26, 36, 44, 52, 60, 4, 12, 20, 28,
  38, 46, 54, 62, 6, 14, 22, 30, 40, 48, 56, 64, 8, 16, 24, 32,
  33, 41, 49, 57, 1, 9, 17, 25, 35, 43, 51, 59, 3, 11, 19, 27,
  37, 45, 53, 61, 5, 13, 21, 29, 39, 47, 55, 63, 7, 15, 23, 31
]
const finalPermutation = initialPermutation.map((_, index) => initialPermutation.indexOf(index + 1) + 1)
const keyLeft = [
  57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18, 10, 2,
  59, 51, 43, 35, 27, 19, 11, 3, 60, 52, 44, 36
]
const keyRight = [
  63, 55, 47, 39, 31, 23, 15, 7, 62, 54, 46, 38, 30, 22, 14, 6,
  61, 53, 45, 37, 29, 21, 13, 5, 28, 20, 12, 4
]
const keyCompression = [
  13, 16, 10, 23, 0, 4, 2, 27, 14, 5, 20, 9, 22, 18, 11, 3,
  25, 7, 15, 6, 26, 19, 12, 1, 40, 51, 30, 36, 46, 54, 29, 39,
  50, 44, 32, 47, 43, 48, 38, 55, 33, 52, 45, 41, 49, 35, 28, 31
]
const rotations = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1]
const expansion = [
  32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11,
  12, 13, 12, 13, 14, 15, 16, 17, 16, 17, 18, 19, 20, 21, 20, 21,
  22, 23, 24, 25, 24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1
]
const roundPermutation = [
  16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10,
  2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25
]
const substitutionBoxes = [
  [
    14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7,
    0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8,
    4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0,
    15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13
  ],
  [
    15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10,
    3, 13, 4, 7, 15, 2, 8, 15, 12, 0, 1, 10, 6, 9, 11, 5,
    0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15,
    13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9
  ],
  [
    10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8,
    13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1,
    13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7,
    1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12
  ],
  [
    7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15,
    13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9,
    10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4,
    3, 15, 0, 6, 10, 10, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14
  ],
  [
    2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9,
    14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6,
    4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14,
    11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3
  ],
  [
    12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11,
    10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8,
    9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6,
    4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13
  ],
  [
    4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1,
    13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6,
    1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2,
    6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12
  ],
  [
    13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7,
    1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2,
    7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8,
    2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11
  ]
]

function permute(value: bigint, width: number, positions: readonly number[]): bigint {
  let result = 0n
  for (const position of positions) {
    result = (result << 1n) | ((value >> BigInt(width - position)) & 1n)
  }
  return result
}

function scheduleKey(key: DataView, offset: number, reverse: boolean): bigint[] {
  const word = (BigInt(key.getUint32(offset, true)) << 32n) | BigInt(key.getUint32(offset + 4, true))
  let left = permute(word, 64, keyLeft)
  let right = permute(word, 64, keyRight)
  const schedule = rotations.map((shift) => {
    left = ((left << BigInt(shift)) | (left >> BigInt(28 - shift))) & 0xfffffffn
    right = ((right << BigInt(shift)) | (right >> BigInt(28 - shift))) & 0xfffffffn
    let subkey = 0n
    for (const position of keyCompression) {
      // The QRC right half starts one bit later than in standard DES.
      const bit = position < 28
        ? (left >> BigInt(27 - position)) & 1n
        : ((right << 4n) >> BigInt(58 - position)) & 1n
      subkey = (subkey << 1n) | bit
    }
    return subkey
  })
  return reverse ? schedule.reverse() : schedule
}

function transformBlock(block: bigint, schedule: readonly bigint[]): bigint {
  const initial = permute(block, 64, initialPermutation)
  let left = initial >> 32n
  let right = initial & 0xffffffffn
  for (const key of schedule) {
    const expanded = permute(right, 32, expansion) ^ key
    let substituted = 0n
    for (const [index, box] of substitutionBoxes.entries()) {
      const group = Number((expanded >> BigInt(42 - index * 6)) & 63n)
      const entry = (group & 32) | ((group & 31) >> 1) | ((group & 1) << 4)
      substituted = (substituted << 4n) | BigInt(box[entry])
    }
    const next = left ^ permute(substituted, 32, roundPermutation)
    left = right
    right = next
  }
  return permute((right << 32n) | left, 64, finalPermutation)
}

export function decryptQrcBlocks(ciphertext: Uint8Array, key: Uint8Array): Uint8Array {
  const keyView = new DataView(key.buffer, key.byteOffset, key.byteLength)
  const schedules = [
    scheduleKey(keyView, 16, true),
    scheduleKey(keyView, 8, false),
    scheduleKey(keyView, 0, true)
  ]
  const input = new DataView(ciphertext.buffer, ciphertext.byteOffset, ciphertext.byteLength)
  const output = new Uint8Array(ciphertext.byteLength)
  const outputView = new DataView(output.buffer)
  for (let offset = 0; offset < output.byteLength; offset += 8) {
    const decrypted = schedules.reduce(transformBlock, input.getBigUint64(offset))
    outputView.setBigUint64(offset, decrypted)
  }
  return output
}
