import { useState, useRef, useEffect, useCallback } from 'react'
import axios from 'axios'

interface Track {
  name: string
  artist: string
  albumArt: string
  previewUrl: string | null
  spotifyUrl: string
}

interface AudioFeatures {
  valence: number
  energy: number
  danceability: number
  instrumentalness: number
  acousticness: number
  tempo: number
}

interface PlaylistResult {
  playlistName: string
  rationale: string
  avoided: string
  tracks: Track[]
  inferredParams: AudioFeatures
}

const LANGUAGES = [
  { code: 'en', label: 'English', icon: '🇬🇧' },
  { code: 'hi', label: 'Hindi', icon: '🇮🇳' },
  { code: 'es', label: 'Spanish', icon: '🇪🇸' },
  { code: 'fr', label: 'French', icon: '🇫🇷' },
  { code: 'de', label: 'German', icon: '🇩🇪' },
  { code: 'it', label: 'Italian', icon: '🇮🇹' },
  { code: 'pt', label: 'Portuguese', icon: '🇧🇷' },
  { code: 'ja', label: 'Japanese', icon: '🇯🇵' },
  { code: 'ko', label: 'Korean', icon: '🇰🇷' },
  { code: 'zh', label: 'Chinese', icon: '🇨🇳' },
  { code: 'ar', label: 'Arabic', icon: '🇸🇦' },
  { code: 'ru', label: 'Russian', icon: '🇷🇺' },
] as const

const LOADING_MESSAGES = [
  'Reading the vibe...',
  'Scanning frequencies...',
  'Matching your energy...',
  'Curating your soundtrack...',
  'Finding the perfect tracks...',
]

function CelebrationBurst() {
  const particles = Array.from({ length: 20 }, (_, i) => {
    const angle = (i / 20) * 360
    const distance = 60 + Math.random() * 120
    const x = Math.cos((angle * Math.PI) / 180) * distance
    const y = Math.sin((angle * Math.PI) / 180) * distance - 40
    const size = 3 + Math.random() * 5
    const colors = ['#6366f1', '#a78bfa', '#c4b5fd', '#e879f9', '#818cf8', '#f472b6']
    const color = colors[Math.floor(Math.random() * colors.length)]
    return { x, y, size, color, delay: Math.random() * 0.3 }
  })

  return (
    <div className="celebration-burst">
      {particles.map((p, i) => (
        <div
          key={i}
          className="burst-particle"
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            left: '50%',
            top: '50%',
            animationDelay: `${p.delay}s`,
            ['--burst-end' as string]: `translate(${p.x}px, ${p.y}px)`,
          }}
        />
      ))}
    </div>
  )
}

function AudioFeatureBar({ label, value, isPercent = true, delay = 0 }: { label: string; value: number; isPercent?: boolean; delay?: number }) {
  const pct = Math.round(isPercent ? value * 100 : (value / 200) * 100)
  const gradient = isPercent
    ? `linear-gradient(90deg, #6366f1 0%, #a78bfa ${pct}%)`
    : `linear-gradient(90deg, #6366f1 0%, #e879f9 ${pct}%)`

  return (
    <div style={{ marginBottom: '16px', animation: `fadeIn 0.5s ${delay}ms cubic-bezier(0.22,1,0.36,1) both` }}>
      <div className="flex justify-between mb-1.5">
        <span style={{ color: '#888', fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>{label}</span>
        <span style={{ color: '#666', fontSize: '11px', fontVariantNumeric: 'tabular-nums' }}>
          {isPercent ? pct + '%' : Math.round(value) + ' BPM'}
        </span>
      </div>
      <div style={{ height: '3px', backgroundColor: '#141414', borderRadius: '2px', overflow: 'hidden' }}>
        <div
          className="feature-bar-fill"
          style={{
            height: '100%',
            width: `${pct}%`,
            background: gradient,
            borderRadius: '2px',
          }}
        />
      </div>
    </div>
  )
}

function TrackItem({ track, index }: { track: Track; index: number }) {
  return (
    <a
      href={track.spotifyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 group track-enter track-card"
      style={{
        textDecoration: 'none',
        animationDelay: `${index * 50}ms`,
        borderRadius: '8px',
        padding: '10px 12px',
        borderBottom: '1px solid #111',
      }}
    >
      <span style={{
        color: '#333',
        fontSize: '12px',
        width: '22px',
        textAlign: 'right',
        flexShrink: 0,
        fontVariantNumeric: 'tabular-nums',
        fontWeight: 500,
      }}>
        {index + 1}
      </span>
      {track.albumArt ? (
        <img
          src={track.albumArt}
          alt={track.name}
          style={{
            width: '44px',
            height: '44px',
            objectFit: 'cover',
            flexShrink: 0,
            borderRadius: '6px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
        />
      ) : (
        <div style={{
          width: '44px',
          height: '44px',
          backgroundColor: '#151515',
          flexShrink: 0,
          borderRadius: '6px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="1.5">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        </div>
      )}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{
          color: '#e5e5e5',
          fontSize: '14px',
          fontWeight: 500,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {track.name}
        </div>
        <div style={{
          color: '#666',
          fontSize: '12px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {track.artist}
        </div>
      </div>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        style={{ flexShrink: 0, opacity: 0, transition: 'opacity 0.2s, transform 0.2s', transform: 'translateX(-4px)' }}
        className="group-hover:opacity-100"
      >
        <path d="M5 12h14M12 5l7 7-7 7" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  )
}

function LoadingScreen() {
  const [msgIndex, setMsgIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex(i => (i + 1) % LOADING_MESSAGES.length)
    }, 2500)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="loading-screen">
      <div className="loading-vinyl">
        {[25, 32, 39, 46].map(inset => (
          <div key={inset} className="vinyl-groove" style={{ inset: `${inset}%` }} />
        ))}
      </div>

      <div className="eq-bars">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="eq-bar" />
        ))}
      </div>

      <div className="loading-text">{LOADING_MESSAGES[msgIndex]}</div>
    </div>
  )
}

export default function App() {
  const [situation, setSituation] = useState('')
  const [language, setLanguage] = useState('en')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PlaylistResult | null>(null)
  const [showParams, setShowParams] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)
  const resultRef = useRef<HTMLDivElement>(null)

  const handleSubmit = useCallback(async () => {
    if (!situation.trim() || loading) return
    setLoading(true)
    setError(null)
    setResult(null)
    setShowCelebration(false)

    try {
      const { data } = await axios.post<PlaylistResult>('/api/curate', {
        situation,
        language,
      })
      setResult(data)
      setShowCelebration(true)
      setTimeout(() => setShowCelebration(false), 2000)
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }, [situation, language, loading])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      handleSubmit()
    }
  }

  const selectedLang = LANGUAGES.find(l => l.code === language)

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a', position: 'relative' }}>
      {/* Ambient background */}
      <div className="ambient-bg">
        <div className="ambient-orb" />
        <div className="ambient-orb" />
        <div className="ambient-orb" />
      </div>

      {/* Floating music notes */}
      {['♪', '♫', '♩', '♬', '♪'].map((note, i) => (
        <span
          key={i}
          className="music-note"
          style={{
            top: `${15 + i * 18}%`,
            left: `${5 + i * 20}%`,
            animationDelay: `${i * -3}s`,
            fontSize: `${18 + i * 4}px`,
          }}
        >
          {note}
        </span>
      ))}

      <div style={{ position: 'relative', zIndex: 1, padding: '60px 24px 120px' }}>
        <div style={{ maxWidth: '720px', margin: '0 auto' }}>

          {/* Header */}
          <div style={{ marginBottom: '48px', textAlign: 'center' }}>
            <div style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: '#555', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 500 }}>
                Mood Curator
              </span>
            </div>
            <h1 style={{
              fontSize: '52px',
              fontWeight: 300,
              color: '#666',
              margin: 0,
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
            }}>
              What are you <span style={{ fontWeight: 600, color: '#d4d4d4' }}>doing</span>
              <span style={{ color: '#6366f1' }}>?</span>
            </h1>
            <p style={{ color: '#444', fontSize: '15px', marginTop: '16px', lineHeight: 1.6 }}>
              Describe your situation and we'll curate the perfect soundtrack.
            </p>
          </div>

          {/* Input Card */}
          <div style={{
            backgroundColor: '#0f0f0f',
            borderRadius: '16px',
            border: '1px solid #1a1a1a',
            padding: '28px',
            marginBottom: '24px',
          }}>
            <div className="textarea-wrapper">
              <textarea
                value={situation}
                onChange={e => setSituation(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="writing a blog post… debugging a gnarly bug… 3am can't sleep… cooking dinner for friends…"
                rows={3}
                style={{
                  width: '100%',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid #1a1a1a',
                  color: '#e5e5e5',
                  fontSize: '17px',
                  fontFamily: 'Inter, system-ui, sans-serif',
                  lineHeight: 1.7,
                  resize: 'none',
                  padding: '0 0 20px 0',
                  caretColor: '#6366f1',
                }}
              />
            </div>

            {/* Music Language Section */}
            <div style={{ marginTop: '20px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px',
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="1.5">
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
                <span style={{ fontSize: '12px', color: '#555', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>
                  Music Language
                </span>
                {language !== 'en' && (
                  <span style={{
                    fontSize: '11px',
                    color: '#6366f1',
                    marginLeft: '4px',
                  }}>
                    — {selectedLang?.label}
                  </span>
                )}
              </div>
              <div className="lang-pills">
                {LANGUAGES.map(lang => (
                  <button
                    key={lang.code}
                    className={`lang-pill ${language === lang.code ? 'active' : ''}`}
                    onClick={() => setLanguage(lang.code)}
                  >
                    <span style={{ marginRight: '6px' }}>{lang.icon}</span>
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit row */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: '16px',
              marginTop: '24px',
              paddingTop: '20px',
              borderTop: '1px solid #141414',
            }}>
              <span style={{ color: '#222', fontSize: '11px', letterSpacing: '0.05em' }}>
                ⌘ + Enter
              </span>
              <button
                onClick={handleSubmit}
                disabled={loading || !situation.trim()}
                className="btn-curate"
                style={{
                  background: situation.trim() && !loading
                    ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                    : '#141414',
                  color: situation.trim() && !loading ? '#fff' : '#333',
                  border: 'none',
                  padding: '12px 32px',
                  fontSize: '13px',
                  fontWeight: 600,
                  fontFamily: 'Inter, system-ui, sans-serif',
                  cursor: situation.trim() && !loading ? 'pointer' : 'default',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  borderRadius: '8px',
                }}
              >
                Curate
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="fade-in" style={{
              color: '#ef4444',
              fontSize: '14px',
              marginBottom: '24px',
              padding: '14px 20px',
              backgroundColor: 'rgba(239,68,68,0.06)',
              borderRadius: '12px',
              border: '1px solid rgba(239,68,68,0.1)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
              {error}
            </div>
          )}

          {/* Loading */}
          {loading && <LoadingScreen />}

          {/* Result */}
          {result && !loading && (
            <div ref={resultRef} className="result-reveal" style={{ position: 'relative' }}>
              {showCelebration && <CelebrationBurst />}

              {/* Playlist Header Card */}
              <div style={{
                backgroundColor: '#0f0f0f',
                borderRadius: '16px',
                border: '1px solid #1a1a1a',
                padding: '32px',
                marginBottom: '16px',
                position: 'relative',
                overflow: 'hidden',
              }}>
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '2px',
                  background: 'linear-gradient(90deg, #6366f1, #a78bfa, #e879f9, #6366f1)',
                  backgroundSize: '200% auto',
                  animation: 'shimmerTitle 4s ease-in-out infinite',
                }} />

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px',
                }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2">
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </svg>
                  <span style={{ fontSize: '11px', color: '#555', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 500 }}>
                    Your Playlist
                  </span>
                </div>

                <h2
                  className="playlist-title"
                  style={{
                    fontSize: '32px',
                    fontWeight: 700,
                    margin: '0 0 20px 0',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.2,
                  }}
                >
                  {result.playlistName}
                </h2>

                <p style={{
                  color: '#999',
                  fontSize: '15px',
                  lineHeight: 1.7,
                  margin: '0 0 16px 0',
                }}>
                  {result.rationale}
                </p>

                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  padding: '12px 16px',
                  backgroundColor: '#0a0a0a',
                  borderRadius: '8px',
                  border: '1px solid #151515',
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2" style={{ marginTop: '2px', flexShrink: 0 }}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <p style={{
                    color: '#555',
                    fontSize: '13px',
                    lineHeight: 1.6,
                    margin: 0,
                    fontStyle: 'italic',
                  }}>
                    <span style={{ fontWeight: 500, fontStyle: 'normal', color: '#666' }}>Avoided: </span>
                    {result.avoided}
                  </p>
                </div>
              </div>

              {/* Tracks Card */}
              <div style={{
                backgroundColor: '#0f0f0f',
                borderRadius: '16px',
                border: '1px solid #1a1a1a',
                padding: '8px 16px',
                marginBottom: '16px',
              }}>
                <div style={{
                  padding: '16px 0 8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                  <span style={{ fontSize: '11px', color: '#555', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 500 }}>
                    {result.tracks.length} Tracks
                  </span>
                </div>
                {result.tracks.map((track, i) => (
                  <TrackItem key={`${track.name}-${i}`} track={track} index={i} />
                ))}
              </div>

              {/* Inferred params Card */}
              <div style={{
                backgroundColor: '#0f0f0f',
                borderRadius: '16px',
                border: '1px solid #1a1a1a',
                overflow: 'hidden',
              }}>
                <button
                  onClick={() => setShowParams(!showParams)}
                  style={{
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    color: '#666',
                    fontSize: '11px',
                    cursor: 'pointer',
                    padding: '18px 24px',
                    fontFamily: 'Inter, system-ui, sans-serif',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontWeight: 500,
                    transition: 'color 0.2s',
                    textAlign: 'left',
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = '#999'}
                  onMouseLeave={e => e.currentTarget.style.color = '#666'}
                >
                  <span style={{
                    transform: showParams ? 'rotate(90deg)' : 'rotate(0deg)',
                    display: 'inline-block',
                    transition: 'transform 0.3s cubic-bezier(0.22,1,0.36,1)',
                    fontSize: '8px',
                  }}>
                    ▶
                  </span>
                  Inferred Audio Parameters
                  <span style={{ flex: 1 }} />
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 20V10M6 20V4M18 20v-4" />
                  </svg>
                </button>

                {showParams && (
                  <div className="params-container" style={{ padding: '0 24px 24px' }}>
                    <div style={{ height: '1px', backgroundColor: '#151515', marginBottom: '20px' }} />
                    <AudioFeatureBar label="Valence" value={result.inferredParams.valence} delay={0} />
                    <AudioFeatureBar label="Energy" value={result.inferredParams.energy} delay={60} />
                    <AudioFeatureBar label="Danceability" value={result.inferredParams.danceability} delay={120} />
                    <AudioFeatureBar label="Instrumentalness" value={result.inferredParams.instrumentalness} delay={180} />
                    <AudioFeatureBar label="Acousticness" value={result.inferredParams.acousticness} delay={240} />
                    <AudioFeatureBar label="Tempo" value={result.inferredParams.tempo} isPercent={false} delay={300} />
                  </div>
                )}
              </div>

              {/* Bottom actions */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '40px' }}>
                <button
                  onClick={() => {
                    setResult(null)
                    setSituation('')
                    setShowParams(false)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  style={{
                    background: 'none',
                    border: '1px solid #1e1e1e',
                    color: '#555',
                    padding: '10px 24px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontFamily: 'Inter, system-ui, sans-serif',
                    cursor: 'pointer',
                    letterSpacing: '0.04em',
                    transition: 'all 0.25s',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = '#6366f1'
                    e.currentTarget.style.color = '#a5b4fc'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = '#1e1e1e'
                    e.currentTarget.style.color = '#555'
                  }}
                >
                  Start Over
                </button>
                <a
                  href="https://accounts.spotify.com/en/login?continue=https://open.spotify.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 24px',
                    background: 'linear-gradient(135deg, #1DB954, #1aa34a)',
                    color: '#000',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    fontFamily: 'Inter, system-ui, sans-serif',
                    cursor: 'pointer',
                    letterSpacing: '0.04em',
                    textDecoration: 'none',
                    transition: 'all 0.25s',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-1px)'
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(29,185,84,0.25)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#000">
                    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
                  </svg>
                  Save to Spotify
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
