# Mood Curator

**You don't listen to music in moods. You listen in situations.**

Mood Curator bridges the gap between what you're *doing* and what you should be *hearing*. Describe your real-life situation in plain text — "debugging a production outage at 2am", "cooking pasta for a first date", "staring at a blank page trying to write" — and an AI that understands cognitive load, energy dynamics, and emotional context will curate a Spotify-powered playlist tailored precisely to your moment.

No genre picking. No mood sliders. Just *you*, in your own words.

---

## How It Works

```
You describe a situation
        ↓
   Claude analyzes it
   (cognitive load, energy needs, time pressure, social context)
        ↓
   Infers audio parameters
   (valence, energy, tempo, instrumentalness, acousticness, danceability)
        ↓
   Spotify returns matching tracks
        ↓
   A named, rationalized playlist — with reasons for what was deliberately avoided
```

The AI doesn't just map "happy → upbeat". It *reasons*:

- Writing a blog post? → High instrumentalness, no English vocals competing with your inner monologue
- Deadline in 2 hours? → Steady BPM, slightly elevated energy, no jarring transitions
- 3am and can't sleep? → Lower energy, warm acousticness — regardless of what you were doing
- Hosting a dinner party? → Higher valence, vocals are fine, keep it social

Every playlist comes with a **rationale** explaining *why* these tracks were chosen, and what was **deliberately avoided** — because knowing what's absent matters as much as what's present.

---

## Music Without Borders

Curate in **12 languages**. Select a music language and the AI shifts its entire recommendation engine — pulling from Bollywood, K-pop, Latin reggaeton, French chanson, or Japanese city pop, all while maintaining the same situational intelligence.

`🇬🇧 English` · `🇮🇳 Hindi` · `🇪🇸 Spanish` · `🇫🇷 French` · `🇩🇪 German` · `🇮🇹 Italian` · `🇧🇷 Portuguese` · `🇯🇵 Japanese` · `🇰🇷 Korean` · `🇨🇳 Chinese` · `🇸🇦 Arabic` · `🇷🇺 Russian`

---

## The Experience

This isn't a form that returns a list. It's a journey.

**Describe** → A dark, ambient canvas with floating music notes and softly drifting orbs. Type your situation into a card that glows when focused.

**Wait** → A spinning vinyl record with animated grooves, an 8-bar equalizer bouncing to an invisible beat, and rotating messages: *"Reading the vibe..."*, *"Scanning frequencies..."*, *"Matching your energy..."*

**Discover** → Your playlist bursts onto screen with a particle celebration. The title shimmers in a purple-to-pink gradient. Tracks slide in one by one with staggered animations and album art. Expand the *Inferred Audio Parameters* panel to see the exact valence, energy, tempo, and danceability the AI targeted — each bar animating into place.

---

## Architecture

```
client/                          server/
├── React 19 + TypeScript        ├── Express + TypeScript
├── Vite 8                       ├── Claude Sonnet 4.5 (Anthropic SDK)
├── Tailwind CSS                 ├── Spotify Web API
└── Axios                        └── ts-node-dev
```

**Frontend** — Single-page React app with hand-crafted CSS animations (no animation libraries). Ambient orb backgrounds, vinyl loading state, confetti burst on results, staggered track reveals, shimmer gradients — all pure CSS + React state.

**Backend** — Express server that orchestrates two API calls: (1) Claude analyzes the situation and returns structured JSON with audio features, seed genres, seed artists, playlist name, rationale, and avoidance reasoning; (2) Spotify's recommendation engine (or search fallback) finds tracks matching those parameters.

**The Prompt** — The system prompt is where the intelligence lives. It encodes heuristics about cognitive load, circadian rhythm, social dynamics, and emotional regulation — turning a freeform situation into six precise audio feature targets.

---

## Quick Start

```bash
# Clone
git clone https://github.com/TabsOverSpaces4/mood-curator.git
cd mood-curator

# Install everything
npm run install:all

# Configure
cp .env.example .env
# Add your keys to .env:
#   ANTHROPIC_API_KEY=your_key
#   SPOTIFY_CLIENT_ID=your_id
#   SPOTIFY_CLIENT_SECRET=your_secret

# Run
npm run dev
```

Opens at [localhost:5173](http://localhost:5173). Server runs on port 3001.

### Prerequisites

- Node.js 18+
- [Anthropic API key](https://console.anthropic.com/)
- [Spotify Developer App](https://developer.spotify.com/dashboard) (Client ID + Secret)

---

## What's Next

- **Spotify OAuth** — Save curated playlists directly to your Spotify library
- **Collaborative curation** — Share a situation link, let friends add to the playlist
- **Feedback loop** — Thumbs up/down on tracks to refine the AI's taste model over time
- **Session memory** — "I'm still debugging" → evolve the playlist without starting over

---

<p align="center">
  <em>Built with Claude Sonnet 4.5 and the Spotify Web API.</em><br/>
  <em>Because the right soundtrack isn't about how you feel — it's about what you're doing.</em>
</p>
