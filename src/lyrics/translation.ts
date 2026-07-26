import type { LyricLine } from './types'

export function bindTranslation(
  source: readonly LyricLine[],
  translations: readonly LyricLine[],
  toleranceMs = 0
): LyricLine[] {
  const result = source.map((line) => ({ ...line }))

  for (const translation of translations) {
    let matchIndex = -1
    let difference = Number.POSITIVE_INFINITY

    for (let index = 0; index < result.length; index += 1) {
      const candidateDifference = Math.abs(translation.start - result[index].start)
      if (candidateDifference <= toleranceMs && candidateDifference < difference) {
        matchIndex = index
        difference = candidateDifference
      }
    }

    if (matchIndex >= 0) result[matchIndex].translation = translation.text
  }

  return result
}
