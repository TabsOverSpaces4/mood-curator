import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID!;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET!;

interface SpotifyToken {
  access_token: string;
  expires_at: number;
}

let tokenCache: SpotifyToken | null = null;
let useRecommendationsEndpoint = true;

export async function getSpotifyToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expires_at) {
    return tokenCache.access_token;
  }

  const credentials = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
  const response = await axios.post(
    'https://accounts.spotify.com/api/token',
    'grant_type=client_credentials',
    {
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );

  tokenCache = {
    access_token: response.data.access_token,
    expires_at: Date.now() + (response.data.expires_in - 60) * 1000,
  };

  return tokenCache.access_token;
}

export async function checkRecommendationsAvailability(): Promise<void> {
  try {
    const token = await getSpotifyToken();
    const response = await axios.get('https://api.spotify.com/v1/recommendations', {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        seed_genres: 'ambient',
        limit: 1,
      },
    });
    useRecommendationsEndpoint = response.status === 200;
    console.log(`[Spotify] Recommendations endpoint: ${useRecommendationsEndpoint ? 'available' : 'unavailable'}`);
  } catch (err: any) {
    const status = err.response?.status;
    if (status === 403 || status === 404) {
      useRecommendationsEndpoint = false;
      console.log(`[Spotify] Recommendations endpoint unavailable (${status}), will use search fallback`);
    }
  }
}

export async function resolveArtistIds(artistNames: string[]): Promise<string[]> {
  if (!artistNames.length) return [];
  const token = await getSpotifyToken();
  const ids: string[] = [];

  for (const name of artistNames.slice(0, 2)) {
    try {
      const response = await axios.get('https://api.spotify.com/v1/search', {
        headers: { Authorization: `Bearer ${token}` },
        params: { q: name, type: 'artist', limit: 1 },
      });
      const artists = response.data.artists?.items;
      if (artists?.length > 0) {
        ids.push(artists[0].id);
      }
    } catch {
      // skip
    }
  }

  return ids;
}

export interface AudioFeatures {
  valence: number;
  energy: number;
  danceability: number;
  instrumentalness: number;
  acousticness: number;
  tempo: number;
}

export interface Track {
  name: string;
  artist: string;
  albumArt: string;
  previewUrl: string | null;
  spotifyUrl: string;
}

export async function getRecommendations(
  seedGenres: string[],
  seedArtistIds: string[],
  audioFeatures: AudioFeatures,
  limit: number,
  seedArtistNames: string[] = []
): Promise<Track[]> {
  const token = await getSpotifyToken();

  if (useRecommendationsEndpoint) {
    try {
      const params: Record<string, string | number> = {
        limit: Math.min(limit, 100),
        seed_genres: seedGenres.slice(0, 3).join(','),
        target_valence: audioFeatures.valence,
        target_energy: audioFeatures.energy,
        target_danceability: audioFeatures.danceability,
        target_instrumentalness: audioFeatures.instrumentalness,
        target_acousticness: audioFeatures.acousticness,
        target_tempo: audioFeatures.tempo,
      };

      if (seedArtistIds.length > 0) {
        const maxGenres = Math.max(1, 3 - seedArtistIds.length);
        params.seed_genres = seedGenres.slice(0, maxGenres).join(',');
        params.seed_artists = seedArtistIds.join(',');
      }

      const response = await axios.get('https://api.spotify.com/v1/recommendations', {
        headers: { Authorization: `Bearer ${token}` },
        params,
      });

      return mapTracks(response.data.tracks);
    } catch (err: any) {
      const status = err.response?.status;
      if (status === 403 || status === 404) {
        useRecommendationsEndpoint = false;
        console.log(`[Spotify] Switched to search fallback (${status})`);
      } else {
        throw err;
      }
    }
  }

  return await searchAndFilterTracks(token, seedGenres, seedArtistNames, limit);
}

async function searchAndFilterTracks(
  token: string,
  seedGenres: string[],
  seedArtistNames: string[],
  limit: number
): Promise<Track[]> {
  const allTracks: any[] = [];
  const seenIds = new Set<string>();

  const addTracks = (items: any[]) => {
    for (const item of items) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        allTracks.push(item);
      }
    }
  };

  const searchQueries: string[] = [];

  // Build queries from artist names
  for (const artist of seedArtistNames.slice(0, 3)) {
    searchQueries.push(`artist:${artist}`);
  }

  // Build queries from genre keywords
  for (const genre of seedGenres.slice(0, 3)) {
    searchQueries.push(genre);
  }

  // Combined query for better relevance
  if (seedArtistNames.length > 0 && seedGenres.length > 0) {
    searchQueries.push(`${seedGenres[0]} ${seedArtistNames[0]}`);
  }

  console.log(`[Spotify] Running ${searchQueries.length} search queries:`, searchQueries);

  for (const q of searchQueries) {
    try {
      const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=track&limit=10&market=US`;
      console.log(`[Spotify] Searching: "${q}" -> ${url}`);
      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log(`[Spotify] Actual request URL: ${response.request?.res?.responseUrl || response.config?.url}`);
      const items = response.data.tracks?.items || [];
      console.log(`[Spotify] Got ${items.length} results for "${q}"`);
      addTracks(items);
    } catch (err: any) {
      console.error(`[Spotify] Search failed for "${q}":`, err.message);
      if (err.response) {
        console.error(`[Spotify] Status: ${err.response.status}, Data:`, JSON.stringify(err.response.data));
      }
    }
  }

  console.log(`[Spotify] Search fallback found ${allTracks.length} unique tracks`);

  // Shuffle and return up to the limit
  const shuffled = allTracks.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, limit).map(mapTrack);
}

function mapTracks(tracks: any[]): Track[] {
  return tracks.map(mapTrack);
}

function mapTrack(track: any): Track {
  return {
    name: track.name,
    artist: track.artists?.map((a: any) => a.name).join(', ') || '',
    albumArt: track.album?.images?.[2]?.url || track.album?.images?.[0]?.url || '',
    previewUrl: track.preview_url || null,
    spotifyUrl: track.external_urls?.spotify || '',
  };
}
