import { callOpenRouter } from "./openrouter";

export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English" },
  { code: "lv", name: "Latvian" },
  { code: "lt", name: "Lithuanian" },
  { code: "et", name: "Estonian" },
  { code: "ru", name: "Russian" },
  { code: "de", name: "German" },
  { code: "fr", name: "French" },
  { code: "es", name: "Spanish" },
  { code: "it", name: "Italian" },
  { code: "pt", name: "Portuguese" },
  { code: "nl", name: "Dutch" },
  { code: "pl", name: "Polish" },
  { code: "sv", name: "Swedish" },
  { code: "fi", name: "Finnish" },
  { code: "da", name: "Danish" },
  { code: "no", name: "Norwegian" },
  { code: "ar", name: "Arabic" },
  { code: "zh", name: "Chinese (Simplified)" },
  { code: "ja", name: "Japanese" },
  { code: "ko", name: "Korean" },
  { code: "hi", name: "Hindi" },
  { code: "tr", name: "Turkish" },
  { code: "uk", name: "Ukrainian" },
];

export async function translateText(
  text: string,
  targetLanguage: string,
  sourceLanguage?: string,
): Promise<string> {
  const targetLang =
    SUPPORTED_LANGUAGES.find((language) => language.code === targetLanguage)?.name ||
    targetLanguage;

  const sourcePart = sourceLanguage ? `from ${sourceLanguage} ` : "";

  const prompt = `Translate the following text
    ${sourcePart}to ${targetLang}.

    Rules:
    - Return ONLY the translated text
    - No explanations or meta-commentary
    - Preserve paragraph breaks
    - Preserve formatting
    - Keep proper nouns as-is unless they
      have a standard translation
    - Maintain the academic/educational tone

    TEXT TO TRANSLATE:
    ${text}`;

  return callOpenRouter([{ role: "user", content: prompt }], {
    temperature: 0.1,
    max_tokens: 4000,
  });
}
