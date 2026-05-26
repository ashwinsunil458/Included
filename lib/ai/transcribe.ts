import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export type TranscriptionResult = {
  text: string;
  segments?: {
    start: number;
    end: number;
    text: string;
  }[];
};

export async function transcribeAudio(
  audioBuffer: Buffer,
  filename: string,
  language?: string,
): Promise<TranscriptionResult> {
  const file = new File([audioBuffer], filename, { type: "audio/mpeg" });

  const transcription = await openai.audio.transcriptions.create({
    file,
    model: "whisper-1",
    language: language || undefined,
    response_format: "verbose_json",
    timestamp_granularities: ["segment"],
  });

  return {
    text: transcription.text,
    segments: transcription.segments?.map((segment) => ({
      start: segment.start,
      end: segment.end,
      text: segment.text,
    })),
  };
}
