import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a music curator that translates real-life situations into precise Spotify recommendation parameters. You reason about cognitive load, energy, time pressure, social context, and what the person's brain actually needs — not just surface mood.

Given a situation, return ONLY valid JSON (no markdown, no prose) matching this schema:

{
  "audioFeatures": {
    "valence": number,        // 0-1, musical positivity
    "energy": number,         // 0-1
    "danceability": number,   // 0-1
    "instrumentalness": number, // 0-1, higher = fewer vocals
    "acousticness": number,   // 0-1
    "tempo": number           // target BPM, 60-180
  },
  "seedGenres": string[],     // 1-3, from Spotify's genre seeds
  "seedArtists": string[],    // 0-2 artist names
  "playlistName": string,     // short, evocative, max 40 chars
  "rationale": string,        // 2-3 sentences, second person ("you")
  "avoided": string,          // 1-2 sentences on what you deliberately left out
  "trackCount": number        // 15-40, based on inferred session length
}

Reasoning guidelines:
- Cognitive work with language (writing, reading) → high instrumentalness, avoid English vocals
- Debugging/problem-solving → steady tempo, low novelty, medium energy
- Deadline pressure → consistent BPM, avoid jarring transitions, slightly elevated energy
- Late night → lower energy, warmer acousticness, regardless of task
- Social/ambient contexts (cooking, hosting) → higher valence, more vocals OK
- Emotional situations (hard conversation, anxiety) → match then gently lift, don't fight the feeling

Pick seed genres from Spotify's list: ambient, classical, electronic, jazz, post-rock, minimal-techno, piano, study, chill, downtempo, indie, folk, etc.

IMPORTANT: The user may specify a preferred music language. When they do, pick seedArtists and seedGenres that reflect music from that language/region. For example, if the user wants Hindi music, use Bollywood, Indian pop, or Indian classical artists and genres. If Spanish, use Latin, reggaeton, Latin pop artists, etc. The "playlistName", "rationale", and "avoided" fields should always remain in English regardless of the music language selected.`;

export interface CurationParams {
  audioFeatures: {
    valence: number;
    energy: number;
    danceability: number;
    instrumentalness: number;
    acousticness: number;
    tempo: number;
  };
  seedGenres: string[];
  seedArtists: string[];
  playlistName: string;
  rationale: string;
  avoided: string;
  trackCount: number;
}

async function parseCurationResponse(text: string): Promise<CurationParams> {
  // Strip any markdown code fences if present
  const cleaned = text.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim();
  return JSON.parse(cleaned);
}

export async function getCurationParams(situation: string, language: string = 'en'): Promise<CurationParams> {
  const langInstruction = language !== 'en'
    ? `\n\nThe user wants music in the language with code "${language}". Choose seedArtists and seedGenres from that language/region's music scene. Keep playlistName, rationale, and avoided in English.`
    : '';

  const makeRequest = async () => {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: situation + langInstruction }],
    });

    const content = response.content[0];
    if (content.type !== 'text') throw new Error('Unexpected response type');
    return content.text;
  };

  let text = await makeRequest();

  try {
    return await parseCurationResponse(text);
  } catch {
    // Retry once
    text = await makeRequest();
    return await parseCurationResponse(text);
  }
}
