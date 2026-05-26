import { callOpenRouter } from "./openrouter";
import type { QuizQuestion } from "@/types/database";

export async function generateQuiz(
  sections: { title: string | null; text: string }[],
  questionCount: number = 10,
): Promise<QuizQuestion[]> {
  const combinedText = sections
    .map((s) => `${s.title ? `Section: ${s.title}\n` : ""}${s.text}`)
    .join("\n\n---\n\n")
    .slice(0, 8000);

  const prompt = `Generate ${questionCount} quiz questions from this educational content.

Create a mix of:
- 60% multiple choice (mcq)
- 20% true/false (true_false)
- 20% fill in the blank (fill_blank)

Return ONLY a valid JSON array:
[
  {
    "id": "q1",
    "type": "mcq",
    "question": "Question text here?",
    "options": [
      { "id": "a", "text": "Option A", "is_correct": false },
      { "id": "b", "text": "Option B", "is_correct": true },
      { "id": "c", "text": "Option C", "is_correct": false },
      { "id": "d", "text": "Option D", "is_correct": false }
    ],
    "correct_answer": "b",
    "explanation": "Explanation why B is correct"
  },
  {
    "id": "q2",
    "type": "true_false",
    "question": "Statement to evaluate.",
    "options": [
      { "id": "true", "text": "True", "is_correct": true },
      { "id": "false", "text": "False", "is_correct": false }
    ],
    "correct_answer": "true",
    "explanation": "Explanation here"
  },
  {
    "id": "q3",
    "type": "fill_blank",
    "question": "The process of ___ involves learning from labeled data.",
    "options": [],
    "correct_answer": "supervised learning",
    "explanation": "Explanation here"
  }
]

Rules:
- Questions must be based ONLY on the content
- No trick questions
- Explanations must be clear and educational
- Fill blank: use ___ as the blank marker
- Return ONLY the JSON array, no other text
- No markdown code blocks

CONTENT:
${combinedText}`;

  const response = await callOpenRouter([{ role: "user", content: prompt }], {
    temperature: 0.3,
    max_tokens: 4000,
  });

  try {
    const cleaned = response.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const questions = JSON.parse(cleaned) as QuizQuestion[];
    if (!Array.isArray(questions)) {
      throw new Error("Expected JSON array of questions");
    }
    return questions;
  } catch (err) {
    console.error("Quiz parse error:", err);
    console.error("Raw response:", response);
    throw new Error("Failed to parse quiz questions");
  }
}
