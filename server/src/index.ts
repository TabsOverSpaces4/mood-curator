import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { checkRecommendationsAvailability } from './services/spotify';
import curateRouter from './routes/curate';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/curate', curateRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

async function start() {
  await checkRecommendationsAvailability();
  app.listen(PORT, () => {
    console.log(`[server] listening on http://localhost:${PORT}`);
  });
}

start().catch(console.error);
