import { callOpenRouter } from "./openrouter";
import type { StudyNotes } from "@/types/database";

export async function generateStudyNotes(
  text: string,
  sectionTitle?: string,
): Promise<StudyNotes> {
  const prompt = `Analyze the following text
    and generate structured study notes.

    Return a JSON object with this exact structure:
    {
      "summary": "2-3 sentence summary of the main points",
      "key_points": [
        "Key point 1",
        "Key point 2",
        "Key point 3",
        "Key point 4",
        "Key point 5"
      ],
      "glossary": [
        {
          "term": "Technical term",
          "definition": "Clear definition",
          "example": "Example usage in context"
        }
      ]
    }

    Rules:
    - summary: 2-3 sentences, captures main ideas
    - key_points: 3-7 most important points
    - glossary: 3-8 important technical terms
    - Return ONLY valid JSON, no other text
    - No markdown, no code blocks

    ${sectionTitle ? `Section title: ${sectionTitle}` : ""}

    TEXT:
    ${text}`;

  const response = await callOpenRouter([{ role: "user", content: prompt }], {
    temperature: 0.2,
    max_tokens: 2000,
  });

  try {
    const cleaned = response
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    return JSON.parse(cleaned) as StudyNotes;
  } catch {
    return {
      summary: "Study notes could not be generated.",
      key_points: [],
      glossary: [],
    };
  }
}
