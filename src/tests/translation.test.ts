import { describe, expect, it } from 'vitest'
import { bindTranslation } from '../lyrics/translation'

describe('translation alignment', () => {
  it('uses the nearest line and the earlier line on a tie', () => {
    const lines = [
      { start: 100, text: 'first' },
      { start: 110, text: 'second' }
    ]
    const result = bindTranslation(lines, [{ start: 105, text: 'translation' }], 5)
    expect(result[0].translation).toBe('translation')
    expect(result[1].translation).toBeUndefined()
  })

  it('does not mutate source lines', () => {
    const line = { start: 0, text: 'source' }
    bindTranslation([line], [{ start: 0, text: 'translation' }])
    expect(line).toEqual({ start: 0, text: 'source' })
  })
})
