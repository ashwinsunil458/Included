import pdfParse from 'pdf-parse'
import mammoth from 'mammoth'

export async function parseDocument(
  buffer: Buffer,
  fileType: 'pdf' | 'docx'
): Promise<string> {
  try {
    if (fileType === 'pdf') {
      const data = await pdfParse(buffer)
      if (!data.text || data.text.trim().length === 0) {
        throw new Error(
          'PDF appears to be empty or image-based. ' +
          'Please use a text-based PDF.'
        )
      }
      return data.text
    }

    if (fileType === 'docx') {
      const result = await mammoth.extractRawText({ 
        buffer 
      })
      if (!result.value || 
          result.value.trim().length === 0) {
        throw new Error(
          'Word document appears to be empty.'
        )
      }
      return result.value
    }

    throw new Error(
      `Unsupported file type: ${fileType}`
    )
  } catch (error) {
    if (error instanceof Error) throw error
    throw new Error('Failed to parse document')
  }
}
