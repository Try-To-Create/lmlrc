import { LyricsParseError } from '../../lyrics/errors'

export function parseLrcTimestamp(
  minutes: string,
  seconds: string,
  fraction: string,
  line?: number
): number {
  const secondValue = Number(seconds)
  if (secondValue >= 60) {
    throw new LyricsParseError('lrc', 'Seconds must be less than 60.', { line })
  }
  const milliseconds = fraction.length === 2 ? Number(fraction) * 10 : Number(fraction)
  return Number(minutes) * 60_000 + secondValue * 1_000 + milliseconds
}

export function formatLrcTimestamp(time: number): string {
  const minutes = Math.floor(time / 60_000).toString().padStart(2, '0')
  const seconds = Math.floor((time % 60_000) / 1_000).toString().padStart(2, '0')
  const milliseconds = Math.floor(time % 1_000).toString().padStart(3, '0')
  return `[${minutes}:${seconds}.${milliseconds}]`
}
