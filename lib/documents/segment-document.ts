export type RawSection = {
  title: string | null
  content: string
  order_index: number
  word_count: number
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function isHeading(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed || trimmed.length > 120) return false
  if (/^#{1,6}\s/.test(trimmed)) return true
  if (
    trimmed === trimmed.toUpperCase() &&
    trimmed.length > 3 &&
    trimmed.length < 80 &&
    !/^\d+$/.test(trimmed)
  ) return true
  if (
    /^\d+\.?\d*\s+[A-Z]/.test(trimmed) &&
    trimmed.length < 80
  ) return true
  if (
    /^(Chapter|Section|Part|Unit|Module)\s+/i
      .test(trimmed)
  ) return true
  return false
}

export function segmentDocument(
  rawText: string
): RawSection[] {
  const cleaned = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  if (!cleaned) return []

  const chunks = cleaned.split(/\n\n+/)
  const sections: RawSection[] = []
  let buffer = ''
  let bufferTitle: string | null = null
  let orderIndex = 0

  const saveSection = (
    content: string,
    title: string | null
  ) => {
    const trimmed = content.trim()
    if (!trimmed) return
    const words = countWords(trimmed)
    if (words < 20) return
    sections.push({
      title,
      content: trimmed,
      order_index: orderIndex++,
      word_count: words,
    })
    buffer = ''
    bufferTitle = null
  }

  for (const chunk of chunks) {
    const trimmed = chunk.trim()
    if (!trimmed) continue

    const firstLine = trimmed.split('\n')[0]

    if (isHeading(firstLine)) {
      if (buffer) saveSection(buffer, bufferTitle)

      const rest = trimmed
        .split('\n')
        .slice(1)
        .join('\n')
        .trim()

      bufferTitle = firstLine
        .replace(/^#{1,6}\s/, '')
        .trim()

      if (rest) {
        buffer = rest
      } else {
        buffer = ''
      }
    } else {
      buffer = buffer
        ? `${buffer}\n\n${trimmed}`
        : trimmed

      if (countWords(buffer) > 800) {
        saveSection(buffer, bufferTitle)
      }
    }
  }

  if (buffer) saveSection(buffer, bufferTitle)

  if (sections.length === 0) {
    sections.push({
      title: 'Document',
      content: cleaned,
      order_index: 0,
      word_count: countWords(cleaned),
    })
  }

  return sections
}
