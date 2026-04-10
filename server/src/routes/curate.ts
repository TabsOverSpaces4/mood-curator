import { Router, Request, Response } from 'express';
import { getCurationParams } from '../services/anthropic';
import { resolveArtistIds, getRecommendations } from '../services/spotify';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  const { situation, language } = req.body;

  if (!situation || typeof situation !== 'string' || situation.trim().length === 0) {
    return res.status(400).json({ error: 'situation is required' });
  }

  const lang = typeof language === 'string' ? language.trim() : 'en';

  try {
    console.log('[curate] getting curation params from Claude...');
    const params = await getCurationParams(situation.trim(), lang);
    console.log('[curate] Claude returned:', JSON.stringify(params, null, 2));

    console.log('[curate] resolving artist IDs...');
    const artistIds = await resolveArtistIds(params.seedArtists);
    console.log('[curate] artist IDs:', artistIds);

    console.log('[curate] getting recommendations...');
    const tracks = await getRecommendations(
      params.seedGenres,
      artistIds,
      params.audioFeatures,
      params.trackCount,
      params.seedArtists
    );
    console.log('[curate] got', tracks.length, 'tracks');

    return res.json({
      playlistName: params.playlistName,
      rationale: params.rationale,
      avoided: params.avoided,
      tracks,
      inferredParams: params.audioFeatures,
    });
  } catch (err: any) {
    console.error('[curate] error:', err.message);
    if (err.response) {
      console.error('[curate] response status:', err.response.status);
      console.error('[curate] response data:', JSON.stringify(err.response.data));
    }
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

export default router;
