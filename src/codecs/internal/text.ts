export function sourceLines(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split('\n')
}

export function isCommentOrBlank(line: string): boolean {
  return /^\s*$/.test(line) || /^\s*(?:\/\/|#)/.test(line)
}
