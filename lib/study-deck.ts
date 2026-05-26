import type { Adaptation, Section } from "@/types/database";

export type StudyFlashcard = {
  id: string;
  front: string;
  back: string;
  type: "term" | "summary";
};

export type StudyRating = "easy" | "good" | "hard" | "again";

const STORAGE_PREFIX = "included-study-ratings-v1";

export function buildStudyFlashcards(sections: Section[], adaptations: Adaptation[]): StudyFlashcard[] {
  const glossaryCards: StudyFlashcard[] = [];
  const summaryCards: StudyFlashcard[] = [];

  for (const adaptation of adaptations) {
    if (adaptation.glossary?.length) {
      adaptation.glossary.forEach((term, ti) => {
        glossaryCards.push({
          id: `g:${adaptation.id}:${ti}`,
          front: term.term,
          back: `${term.definition}${term.example ? `\n\nExample: ${term.example}` : ""}`,
          type: "term",
        });
      });
    }
  }

  adaptations.forEach((adaptation, index) => {
    const summary = adaptation.study_notes?.summary?.trim();
    if (!summary) return;
    const sectionTitle =
      sections.find((s) => s.id === adaptation.section_id)?.title || `Section ${index + 1}`;
    summaryCards.push({
      id: `s:${adaptation.id}`,
      front: `What is the main idea of: ${sectionTitle}?`,
      back: summary,
      type: "summary",
    });
  });

  const cards: StudyFlashcard[] = [...glossaryCards, ...summaryCards];

  if (cards.length === 0) {
    for (const section of sections) {
      if (section.title) {
        const raw = section.raw_text ?? "";
        const preview = raw.length > 300 ? `${raw.slice(0, 300)}...` : raw;
        cards.push({
          id: `raw:${section.id}`,
          front: section.title,
          back: preview,
          type: "summary",
        });
      }
    }
  }

  return cards;
}

export function studyDeckSignature(cards: Pick<StudyFlashcard, "front">[]): string {
  return cards.map((c) => c.front).join("\0");
}

function storageKey(documentId: string): string {
  return `${STORAGE_PREFIX}:${documentId}`;
}

export function readStudyRatings(documentId: string, signature: string): Record<number, StudyRating> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(storageKey(documentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { sig: string; ratings: Record<string, StudyRating> };
    if (parsed.sig !== signature) return null;
    const out: Record<number, StudyRating> = {};
    for (const [k, v] of Object.entries(parsed.ratings ?? {})) {
      out[Number(k)] = v;
    }
    return out;
  } catch {
    return null;
  }
}

export function clearStudyRatings(documentId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(storageKey(documentId));
  } catch {
    // ignore
  }
}

export function appendStudyRating(
  documentId: string,
  signature: string,
  index: number,
  rating: StudyRating,
): void {
  if (typeof window === "undefined") return;
  try {
    const key = storageKey(documentId);
    const raw = localStorage.getItem(key);
    let ratings: Record<string, StudyRating> = {};
    if (raw) {
      const parsed = JSON.parse(raw) as { sig: string; ratings: Record<string, StudyRating> };
      if (parsed.sig === signature) {
        ratings = { ...parsed.ratings };
      }
    }
    ratings[String(index)] = rating;
    localStorage.setItem(key, JSON.stringify({ sig: signature, ratings }));
  } catch {
    // ignore quota / private mode
  }
}
