import OpenAI from "openai";

type Voice = {
  id: string;
  name: string;
};

type ElevenLabsVoicesResponse = {
  voices?: Array<{
    voice_id?: string;
    name?: string;
  }>;
};

const DEFAULT_ELEVEN_MODEL = "eleven_multilingual_v2";

export async function generateTTS(
  text: string,
  options?: {
    voice_id?: string;
    speed?: number;
  },
): Promise<Buffer> {
  const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = (options?.voice_id || process.env.ELEVENLABS_DEFAULT_VOICE_ID)?.trim();
  const elevenModel =
    process.env.ELEVENLABS_DEFAULT_MODEL?.trim() || DEFAULT_ELEVEN_MODEL;

  if (elevenLabsApiKey && !voiceId) {
    console.warn(
      "[TTS] ELEVENLABS_API_KEY is set but ELEVENLABS_DEFAULT_VOICE_ID is missing — skipping ElevenLabs.",
    );
  }

  if (elevenLabsApiKey && voiceId) {
    try {
      const url = new URL(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      );
      url.searchParams.set("output_format", "mp3_44100_128");

      const response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "xi-api-key": elevenLabsApiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg,audio/*,*/*",
        },
        body: JSON.stringify({
          text: text.slice(0, 5000),
          model_id: elevenModel,
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            speed: options?.speed || 1.0,
          },
        }),
      });

      if (response.ok) {
        const arrayBuffer = await response.arrayBuffer();
        const buf = Buffer.from(arrayBuffer);
        if (buf.length < 32) {
          console.warn(
            "[TTS] ElevenLabs returned a very small payload (likely an error body); trying OpenAI.",
            buf.toString("utf8", 0, Math.min(buf.length, 200)),
          );
        } else {
          return buf;
        }
      } else {
        const errText = await response.text();
        console.warn(
          "[TTS] ElevenLabs HTTP",
          response.status,
          errText.slice(0, 400),
        );
      }
    } catch (err) {
      console.warn("[TTS] ElevenLabs request error, falling back to OpenAI:", err);
    }
  }

  const openaiApiKey = process.env.OPENAI_API_KEY;

  if (openaiApiKey) {
    try {
      console.info("[TTS] Using OpenAI speech synthesis");
      const openai = new OpenAI({ apiKey: openaiApiKey });
      const response = await openai.audio.speech.create({
        model: "tts-1",
        voice: "nova",
        input: text.slice(0, 4096),
      });

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (err) {
      console.warn("[TTS] OpenAI speech failed:", err);
    }
  }

  throw new Error(
    "TTS generation failed: set ELEVENLABS_API_KEY + ELEVENLABS_DEFAULT_VOICE_ID and/or OPENAI_API_KEY, then restart the dev server. Check the server console for ElevenLabs/OpenAI errors.",
  );
}

export async function getAvailableVoices(): Promise<Voice[]> {
  const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;

  if (!elevenLabsApiKey) {
    return [];
  }

  try {
    const response = await fetch("https://api.elevenlabs.io/v1/voices", {
      headers: {
        "xi-api-key": elevenLabsApiKey,
      },
    });

    if (!response.ok) {
      return [];
    }

    const data = (await response.json()) as ElevenLabsVoicesResponse;

    return (data.voices ?? [])
      .filter((voice) => voice.voice_id && voice.name)
      .map((voice) => ({
        id: voice.voice_id as string,
        name: voice.name as string,
      }));
  } catch {
    return [];
  }
}
