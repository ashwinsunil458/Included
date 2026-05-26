import {
  AlignmentType,
  BorderStyle,
  Document as DocxDocument,
  Footer,
  HeadingLevel,
  PageNumber,
  Packer,
  Paragraph,
  TextRun,
} from "docx";

type GlossaryTerm = {
  term: string;
  definition: string;
  example: string;
};

type StudyNotesBlock = {
  summary: string;
  key_points: string[];
  glossary: GlossaryTerm[];
};

type PackAdaptation = {
  simplified_text: string | null;
  study_notes: StudyNotesBlock | null;
};

export type PackSection = {
  title: string | null;
  raw_text: string;
  adaptations: Partial<Record<string, PackAdaptation>>;
  study_notes: StudyNotesBlock | null;
};

export type PackContent = {
  document: { title: string | null; filename: string };
  sections: PackSection[];
  quiz: {
    id: string;
    type: string;
    question: string;
    options: { id: string; text: string; is_correct: boolean }[];
    correct_answer: string;
    explanation: string;
  }[] | null;
};

const LEVEL_ORDER = ["basic", "standard", "advanced"] as const;

function pickNotes(section: PackSection): StudyNotesBlock | null {
  if (section.study_notes) return section.study_notes;
  for (const level of LEVEL_ORDER) {
    const n = section.adaptations[level]?.study_notes;
    if (n && (n.summary || (n.key_points?.length ?? 0) > 0 || (n.glossary?.length ?? 0) > 0)) return n;
  }
  const first = Object.values(section.adaptations).find((a) => a?.study_notes)?.study_notes;
  return first ?? null;
}

function adaptationKeys(section: PackSection): number {
  return Object.keys(section.adaptations ?? {}).length;
}

export async function generateStudyPackDocx(content: PackContent): Promise<Buffer> {
  const children: Paragraph[] = [];

  const displayTitle = content.document.title || content.document.filename || "Study pack";

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 2000, after: 400 },
      children: [
        new TextRun({
          text: displayTitle,
          bold: true,
          size: 48,
          font: "Arial",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 200 },
      children: [
        new TextRun({
          text: "AI-Generated Study Pack",
          size: 28,
          font: "Arial",
          italics: true,
          color: "666666",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 200 },
      children: [
        new TextRun({
          text: `Generated: ${new Date().toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}`,
          size: 22,
          font: "Arial",
          color: "888888",
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 200, after: 400 },
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: 6,
          color: "4F46E5",
          space: 1,
        },
      },
      children: [new TextRun({ text: "" })],
    }),
  );

  const sectionsWithContent = content.sections.filter((s) => pickNotes(s) || adaptationKeys(s) > 0);

  if (sectionsWithContent.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 },
        children: [
          new TextRun({
            text: "Study Notes",
            font: "Arial",
            size: 36,
            bold: true,
          }),
        ],
      }),
    );

    for (const section of sectionsWithContent) {
      const notes = pickNotes(section);
      if (!notes) continue;

      if (section.title) {
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 320, after: 160 },
            children: [
              new TextRun({
                text: section.title,
                font: "Arial",
                size: 28,
                bold: true,
              }),
            ],
          }),
        );
      }

      if (notes.summary) {
        children.push(
          new Paragraph({
            spacing: { before: 0, after: 80 },
            children: [
              new TextRun({
                text: "Summary",
                font: "Arial",
                size: 22,
                bold: true,
                color: "4F46E5",
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 0, after: 200 },
            children: [
              new TextRun({
                text: notes.summary,
                font: "Arial",
                size: 22,
              }),
            ],
          }),
        );
      }

      if (notes.key_points?.length) {
        children.push(
          new Paragraph({
            spacing: { before: 0, after: 80 },
            children: [
              new TextRun({
                text: "Key Points",
                font: "Arial",
                size: 22,
                bold: true,
                color: "4F46E5",
              }),
            ],
          }),
        );
        for (const point of notes.key_points) {
          children.push(
            new Paragraph({
              spacing: { before: 40, after: 40 },
              indent: { left: 360 },
              children: [
                new TextRun({
                  text: "\u2022  ",
                  font: "Arial",
                  size: 22,
                  color: "4F46E5",
                }),
                new TextRun({
                  text: point,
                  font: "Arial",
                  size: 22,
                }),
              ],
            }),
          );
        }
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 0 },
            children: [new TextRun({ text: "" })],
          }),
        );
      }
    }
  }

  const allTerms: GlossaryTerm[] = [];
  const seenTerms = new Set<string>();

  for (const section of content.sections) {
    const notes = pickNotes(section);
    if (notes?.glossary) {
      for (const term of notes.glossary) {
        const key = term.term.toLowerCase();
        if (!seenTerms.has(key)) {
          seenTerms.add(key);
          allTerms.push(term);
        }
      }
    }
  }

  if (allTerms.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 },
        children: [
          new TextRun({
            text: "Glossary",
            font: "Arial",
            size: 36,
            bold: true,
          }),
        ],
      }),
    );

    for (const term of allTerms) {
      children.push(
        new Paragraph({
          spacing: { before: 200, after: 60 },
          children: [
            new TextRun({
              text: term.term,
              font: "Arial",
              size: 24,
              bold: true,
              color: "1A1A1A",
            }),
          ],
        }),
        new Paragraph({
          spacing: { before: 0, after: 60 },
          children: [
            new TextRun({
              text: term.definition,
              font: "Arial",
              size: 22,
              color: "333333",
            }),
          ],
        }),
      );
      if (term.example) {
        children.push(
          new Paragraph({
            spacing: { before: 0, after: 160 },
            children: [
              new TextRun({
                text: "Example: ",
                font: "Arial",
                size: 20,
                bold: true,
                italics: true,
                color: "666666",
              }),
              new TextRun({
                text: term.example,
                font: "Arial",
                size: 20,
                italics: true,
                color: "666666",
              }),
            ],
          }),
        );
      }
    }
  }

  const sectionsWithAdaptations = content.sections.filter((s) => adaptationKeys(s) > 0);

  if (sectionsWithAdaptations.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 },
        children: [
          new TextRun({
            text: "Simplified Content",
            font: "Arial",
            size: 36,
            bold: true,
          }),
        ],
      }),
    );

    for (const section of sectionsWithAdaptations) {
      if (section.title) {
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 320, after: 160 },
            children: [
              new TextRun({
                text: section.title,
                font: "Arial",
                size: 28,
                bold: true,
              }),
            ],
          }),
        );
      }

      const extraLevels = Object.keys(section.adaptations).filter(
        (k): k is string => !(LEVEL_ORDER as readonly string[]).includes(k),
      );
      const orderedLevels = [...LEVEL_ORDER.filter((l) => section.adaptations[l]), ...extraLevels];

      for (const level of orderedLevels) {
        const adaptation = section.adaptations[level];
        if (!adaptation?.simplified_text) continue;

        children.push(
          new Paragraph({
            spacing: { before: 120, after: 80 },
            children: [
              new TextRun({
                text: `${level.charAt(0).toUpperCase() + level.slice(1)} Level`,
                font: "Arial",
                size: 20,
                bold: true,
                color: "4F46E5",
                allCaps: true,
              }),
            ],
          }),
        );

        const cleanText = adaptation.simplified_text.replace(/\[VISUAL:[^\]]*\]/gi, "").trim();
        for (const para of cleanText.split("\n\n")) {
          if (para.trim()) {
            children.push(
              new Paragraph({
                spacing: { before: 60, after: 120 },
                children: [
                  new TextRun({
                    text: para.trim(),
                    font: "Arial",
                    size: 22,
                  }),
                ],
              }),
            );
          }
        }
      }
    }
  }

  if (content.quiz?.length) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 },
        children: [
          new TextRun({
            text: "Quiz",
            font: "Arial",
            size: 36,
            bold: true,
          }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 240 },
        children: [
          new TextRun({
            text: `${content.quiz.length} questions`,
            font: "Arial",
            size: 22,
            color: "666666",
            italics: true,
          }),
        ],
      }),
    );

    content.quiz.forEach((q, index) => {
      children.push(
        new Paragraph({
          spacing: { before: 240, after: 120 },
          children: [
            new TextRun({
              text: `${index + 1}. `,
              font: "Arial",
              size: 24,
              bold: true,
              color: "4F46E5",
            }),
            new TextRun({
              text: q.question,
              font: "Arial",
              size: 24,
              bold: true,
            }),
          ],
        }),
      );

      if (q.type === "fill_blank") {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 80 },
            indent: { left: 360 },
            children: [
              new TextRun({
                text: "Answer: _______________",
                font: "Arial",
                size: 22,
                color: "888888",
              }),
            ],
          }),
        );
      } else if (q.type === "true_false") {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 40 },
            indent: { left: 360 },
            children: [
              new TextRun({
                text: "○  True",
                font: "Arial",
                size: 22,
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 40, after: 80 },
            indent: { left: 360 },
            children: [
              new TextRun({
                text: "○  False",
                font: "Arial",
                size: 22,
              }),
            ],
          }),
        );
      } else {
        for (const option of q.options ?? []) {
          children.push(
            new Paragraph({
              spacing: { before: 40, after: 40 },
              indent: { left: 360 },
              children: [
                new TextRun({
                  text: `${String(option.id).toUpperCase()}.  ${option.text}`,
                  font: "Arial",
                  size: 22,
                }),
              ],
            }),
          );
        }
      }

      const ans = String(q.correct_answer ?? "").toUpperCase();
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          indent: { left: 360 },
          children: [
            new TextRun({
              text: `Answer: ${ans}`,
              font: "Arial",
              size: 20,
              bold: true,
              color: "16A34A",
            }),
          ],
        }),
        new Paragraph({
          spacing: { before: 0, after: 200 },
          indent: { left: 360 },
          children: [
            new TextRun({
              text: q.explanation ?? "",
              font: "Arial",
              size: 20,
              italics: true,
              color: "666666",
            }),
          ],
        }),
      );
    });
  }

  const footerTitle = displayTitle;

  const doc = new DocxDocument({
    styles: {
      default: {
        document: {
          run: { font: "Arial", size: 22 },
        },
      },
      paragraphStyles: [
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: {
            size: 36,
            bold: true,
            font: "Arial",
            color: "1A1A1A",
          },
          paragraph: {
            spacing: { before: 400, after: 200 },
            outlineLevel: 0,
            border: {
              bottom: {
                style: BorderStyle.SINGLE,
                size: 4,
                color: "4F46E5",
                space: 1,
              },
            },
          },
        },
        {
          id: "Heading2",
          name: "Heading 2",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: {
            size: 28,
            bold: true,
            font: "Arial",
            color: "1A1A1A",
          },
          paragraph: {
            spacing: { before: 300, after: 160 },
            outlineLevel: 1,
          },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `${footerTitle} — IncludEd Study Pack  |  Page `,
                    font: "Arial",
                    size: 18,
                    color: "888888",
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: "Arial",
                    size: 18,
                    color: "888888",
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return await Packer.toBuffer(doc);
}
