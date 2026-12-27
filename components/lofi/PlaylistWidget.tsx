'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence, useDragControls } from 'framer-motion'
import { Plus, Trash2, Music2, Play, Pause, SkipForward, SkipBack, Repeat, Repeat1, Shuffle, Volume2, Volume1, VolumeX, ChevronDown, ChevronUp } from 'lucide-react'
import { registerPlaylist } from '@/lib/audio/background'
import * as queueRules from '@/lib/playlist/queue'
import { EMPTY_QUEUE, type Queue, type Track } from '@/lib/playlist/queue'

const styleSheet = `
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #ffe3f1;
    cursor: pointer;
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.8);
  }
  
  input[type='range']::-moz-range-thumb {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #ffe3f1;
    cursor: pointer;
    border: none;
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.8);
  }
`

if (typeof document !== 'undefined') {
  const style = document.createElement('style')
  style.textContent = styleSheet
  document.head.appendChild(style)
}

declare global {
  interface Window {
    YT: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string
          width?: string | number
          height?: string | number
          playerVars: Record<string, number | string>
          events: {
            onReady?: () => void
            onStateChange?: (e: { data: number }) => void
          }
        }
      ) => {
        loadVideoById: (id: string) => void
        playVideo: () => void
        pauseVideo: () => void
        destroy: () => void
        getCurrentTime: () => number
        getDuration: () => number
        seekTo: (seconds: number, allowSeekAhead: boolean) => void
        getPlayerState: () => number
        setVolume: (volume: number) => void
      }
      PlayerState: { ENDED: number; PLAYING: number; PAUSED: number }
    }
    onYouTubeIframeAPIReady: () => void
  }
}

const DEFAULT_TRACKS = [
  {
    id: '6L7AB6w2dgI',
    url: 'https://www.youtube.com/watch?v=6L7AB6w2dgI',
    title: 'Loading...',
  },
]

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  try {
    const nameEQ = name + '='
    const cookies = document.cookie.split(';')
    for (let cookie of cookies) {
      cookie = cookie.trim()
      if (cookie.startsWith(nameEQ)) {
        return decodeURIComponent(cookie.substring(nameEQ.length))
      }
    }
  } catch (e) {
    console.warn('Failed to read cookie:', e)
  }
  return null
}

function setCookie(name: string, value: string, days: number = 365): void {
  if (typeof document === 'undefined') return
  try {
    const date = new Date()
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
    const expires = `expires=${date.toUTCString()}`
    const cookieValue = `${name}=${encodeURIComponent(value)};${expires};path=/;SameSite=Lax`
    document.cookie = cookieValue
  } catch (e) {
    console.warn('Failed to set cookie:', e)
  }
}

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ]
  for (const p of patterns) {
    const m = url.match(p)
    if (m) return m[1]
  }
  return null
}

async function fetchTitle(videoId: string): Promise<string> {
  try {
    const res = await fetch(
      `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`
    )
    const data = await res.json()
    return data.title || videoId
  } catch {
    return videoId
  }
}

function formatTime(sec: number): string {
  if (!isFinite(sec) || isNaN(sec)) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function BeatBars() {
  const heights = [0.6, 1, 0.75, 0.9]
  const delays = [0, 0.15, 0.08, 0.22]
  return (
    <span className="flex items-end gap-[2px]" style={{ height: 12 }}>
      {heights.map((h, i) => (
        <motion.span
          key={i}
          className="block rounded-full"
          style={{
            width: 2,
            background: 'hsl(330 100% 85%)',
            originY: 1,
          }}
          animate={{
            scaleY: [h * 0.4, h, h * 0.55, h * 0.85, h * 0.4],
          }}
          transition={{
            repeat: Infinity,
            duration: 2.4,
            delay: delays[i],
            ease: 'easeInOut',
          }}
          initial={{ scaleY: h * 0.4, height: 12 }}
        />
      ))}
    </span>
  )
}

export default function PlaylistWidget({ 
  containerRef 
}: { 
  containerRef?: React.RefObject<HTMLDivElement | null> 
}) {
  const [queue, setQueue] = useState<Queue>(EMPTY_QUEUE)
  const { tracks, index: currentIdx, loopMode } = queue
  const currentTrack = queueRules.currentTrack(queue)
  const [inputVal, setInputVal] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(70)
  const [showVolumeControl, setShowVolumeControl] = useState(false)
  const [playerReady, setPlayerReady] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(() => window.innerWidth < 640)
  const dragControls = useDragControls()
  const playerRef = useRef<ReturnType<typeof window.YT.Player> | null>(null)
  const playerContainerRef = useRef<HTMLDivElement>(null)
  const ytApiLoaded = useRef(false)
  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null)
  // Always-current ref for handleTrackEnd to avoid stale closure inside YT callback
  const handleTrackEndRef = useRef<() => void>(() => {})

  const startProgressPoll = useCallback(() => {
    if (progressInterval.current) clearInterval(progressInterval.current)
    progressInterval.current = setInterval(() => {
      if (!playerRef.current) return
      try {
        const ct = playerRef.current.getCurrentTime()
        const dur = playerRef.current.getDuration()
        setCurrentTime(ct)
        setDuration(dur)
      } catch {}
    }, 500)
  }, [])

  const stopProgressPoll = useCallback(() => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current)
      progressInterval.current = null
    }
  }, [])

  useEffect(() => () => stopProgressPoll(), [stopProgressPoll])

  useEffect(
    () =>
      registerPlaylist({
        pause: () => {
          const player = playerRef.current
          if (typeof player?.getPlayerState !== 'function') return false
          if (player.getPlayerState() !== window.YT.PlayerState.PLAYING) return false
          player.pauseVideo()
          return true
        },
        resume: () => playerRef.current?.playVideo(),
      }),
    []
  )

  useEffect(() => {
    let cancelled = false
    const loadTracks = (loaded: Track[]) => {
      if (!cancelled) setQueue((q) => ({ ...q, tracks: loaded }))
    }
    const initDefault = async () => {
      const titles = await Promise.all(DEFAULT_TRACKS.map((t) => fetchTitle(t.id)))
      loadTracks(DEFAULT_TRACKS.map((t, i) => ({ ...t, title: titles[i] })))
    }

    try {
      const saved = JSON.parse(getCookie('lofi-playlist') ?? '[]')
      if (Array.isArray(saved) && saved.length > 0) loadTracks(saved)
      else initDefault()
    } catch (e) {
      console.warn('Failed to load playlist from cookie:', e)
      initDefault()
    }
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (tracks.length > 0) {
      setCookie('lofi-playlist', JSON.stringify(tracks))
    }
  }, [tracks])

useEffect(() => {
  const initYTPlayer = () => {
    if (!playerContainerRef.current || playerRef.current) return

    try {
      playerRef.current = new window.YT.Player(playerContainerRef.current, {
        width: '1',
        height: '1',
        videoId: '',
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          autoplay: 1,
          controls: 0,
          rel: 0,
          showinfo: 0,
          modestbranding: 1,
          fs: 0,
          playsinline: 1,
          enablejsapi: 1,
        },
        events: {
          onReady: () => setPlayerReady(true),
          onStateChange: (e) => {
            if (e.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true)
              startProgressPoll()
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false)
              stopProgressPoll()
            } else if (e.data === window.YT.PlayerState.ENDED) {
              setIsPlaying(false)
              stopProgressPoll()
              handleTrackEndRef.current()
            }
          },
        },
      })
    } catch (e) {
      console.warn('Failed to initialize YT Player:', e)
    }
  }

  // BƯỚC QUAN TRỌNG: Nếu global object YT đã sẵn sàng (ở các lần remount sau)
  if (window.YT && window.YT.Player) {
    initYTPlayer()
  } else {
    const existingCallback = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (existingCallback) existingCallback()
      initYTPlayer()
    }

    if (!document.getElementById('yt-api-script')) {
      const tag = document.createElement('script')
      tag.id = 'yt-api-script'
      tag.src = 'https://www.youtube.com/iframe_api'
      tag.async = true
      document.head.appendChild(tag)
    }
  }

  return () => {
    stopProgressPoll()
    if (playerRef.current && typeof playerRef.current.destroy === 'function') {
      try {
        playerRef.current.destroy()
        playerRef.current = null
      } catch (e) {
        console.warn('Failed to destroy YT player instance:', e)
      }
    }
  }
}, [startProgressPoll, stopProgressPoll])

  useEffect(() => {
    if (!playerRef.current || !playerReady || !currentTrack) return
    const trackId = currentTrack.id
    try {
      const p: any = playerRef.current
      if (!p) throw new Error('playerRef missing')

      if (typeof p.loadVideoById === 'function') {
        p.loadVideoById(trackId)
      } else if (typeof p.cueVideoById === 'function') {
        p.cueVideoById(trackId)
      } else {
        try {
          const iframe = typeof p.getIframe === 'function' ? p.getIframe() : null
          if (iframe && 'src' in iframe) {
            iframe.src = `https://www.youtube.com/embed/${trackId}?enablejsapi=1&autoplay=1`
          } else {
            console.warn('YT player missing load/cue methods and iframe not found')
          }
        } catch (fbErr) {
          console.warn('Fallback failed setting iframe src:', fbErr)
        }
      }

      const timer = setTimeout(() => {
        try {
          if (p && typeof p.playVideo === 'function') {
            p.playVideo()
          }
        } catch (e) {
          console.warn('Failed to play video:', e)
        }
      }, 200)
      setCurrentTime(0)
      setDuration(0)
      return () => clearTimeout(timer)
    } catch (e) {
      console.warn('Failed to load video:', e)
    }
  }, [currentTrack?.id, playerReady])

  const moveTo = (target: Queue) => {
    const sameVideo = queueRules.currentTrack(target)?.id === currentTrack?.id
    setQueue(target)
    if (!sameVideo || !currentTrack || !playerReady) return
    playerRef.current?.seekTo(0, true)
    playerRef.current?.playVideo()
  }

  handleTrackEndRef.current = () => moveTo(queueRules.afterTrackEnds(queue))

  const togglePlay = () => {
    if (!playerRef.current || tracks.length === 0) return
    try {
      if (isPlaying) {
        playerRef.current.pauseVideo()
      } else {
        playerRef.current.playVideo()
      }
    } catch {}
  }

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!playerRef.current || duration <= 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    const seekTo = ratio * duration
    try {
      playerRef.current.seekTo(seekTo, true)
      setCurrentTime(seekTo)
    } catch {}
  }

  const addTrack = async () => {
    const id = extractVideoId(inputVal.trim())
    if (!id) return
    setIsLoading(true)
    const title = await fetchTitle(id)
    const newTrack: Track = { id, title, url: inputVal.trim() }
    setQueue((q) => queueRules.add(q, newTrack))
    setInputVal('')
    setIsLoading(false)
  }

  const removeTrack = (idx: number) => setQueue(queueRules.remove(queue, idx))

  const playTrack = (idx: number) => {
    if (idx === currentIdx) {
      togglePlay()
    } else {
      moveTo(queueRules.select(queue, idx))
    }
  }

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume)
    if (playerRef.current) {
      try {
        playerRef.current.setVolume(newVolume)
      } catch {}
    }
  }

  useEffect(() => {
    const handleClickOutside = () => {
      setShowVolumeControl(false)
    }
    if (showVolumeControl) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [showVolumeControl])

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <motion.div
      layout
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={containerRef}
      dragElastic={0}
      className="w-full max-w-[288px] sm:w-72 rounded-2xl p-3 sm:p-4 flex flex-col gap-3"
      style={{ 
        background: 'rgba(255, 220, 235, 0.02)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        border: '1px solid rgba(255, 200, 220, 0.06)',
        touchAction: 'none'
      }}
    >
      <div style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0, pointerEvents: 'none' }}>
        <div ref={playerContainerRef} />
      </div>

      <div 
        onPointerDown={(e) => dragControls.start(e)} 
        className="flex items-center justify-between w-full cursor-move select-none"
      >
        <div className="flex items-center gap-2 truncate flex-1 mr-2">
          {isPlaying ? <BeatBars /> : <Music2 size={14} style={{ color: 'hsl(330 100% 92%)', flexShrink: 0 }} />}
          <span
            className="text-xs font-semibold tracking-widest uppercase truncate"
            style={{ fontFamily: 'var(--font-body)', color: 'hsl(330 100% 92%)' }}
          >
            {isCollapsed && tracks.length > 0 ? (currentTrack?.title ?? 'Đang phát...') : 'Playlist học bài'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0" onPointerDown={(e) => e.stopPropagation()}>
          {isCollapsed && tracks.length > 0 && (
            <button
              onClick={(e) => { e.stopPropagation(); togglePlay(); }}
              className="tap-area w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-[#ffe3f1] transition-colors"
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
            </button>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="tap-area w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/5"
            style={{ color: 'hsl(330 100% 92%)' }}
          >
            {isCollapsed ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="flex flex-col gap-3 overflow-hidden"
          >
            {tracks.length > 0 && (
              <div className="flex flex-col gap-2 pt-1">
                <p className="text-sm truncate text-center font-semibold text-[#ffe3f1]" style={{ fontFamily: 'var(--font-body)' }}>
                  {currentTrack?.title ?? ''}
                </p>

                <div className="relative h-1 rounded-full cursor-pointer overflow-hidden bg-white/5" onClick={handleSeek}>
                  <motion.div
                    className="absolute left-0 top-0 h-full rounded-full"
                    style={{
                      width: `${progressPercent}%`,
                      background: 'hsl(330 100% 90%)',
                      boxShadow: '0 0 6px rgba(255, 180, 210, 0.5)',
                    }}
                    transition={{ ease: 'linear', duration: 0.5 }}
                  />
                </div>

                <div className="flex justify-between text-[10px] -mt-1 font-medium text-[#ffe3f1]/90" style={{ fontFamily: 'var(--font-body)' }}>
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>

                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={() => setQueue(queueRules.cycleLoopMode(queue))}
                    className="tap-area w-8 h-8 flex items-center justify-center transition-all hover:scale-110"
                    style={{ color: loopMode === 'all' ? 'rgba(255,225,235,0.7)' : 'hsl(330 100% 92%)' }}
                  >
                    {loopMode === 'one' ? <Repeat1 size={16} /> : loopMode === 'shuffle' ? <Shuffle size={16} /> : <Repeat size={16} />}
                  </button>

                  <button onClick={() => moveTo(queueRules.previous(queue))} className="tap-area w-8 h-8 flex items-center justify-center hover:scale-110 transition-all text-[#ffe3f1]/90 hover:text-white">
                    <SkipBack size={18} />
                  </button>
                  
                  <motion.button
                    onClick={togglePlay}
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.95 }}
                    className="tap-area w-10 h-10 rounded-full flex items-center justify-center bg-white/5 text-[#ffe3f1] hover:bg-white/15"
                    style={{ border: '1px solid rgba(255, 200, 220, 0.1)' }}
                  >
                    {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                  </motion.button>

                  <button onClick={() => moveTo(queueRules.next(queue))} className="tap-area w-8 h-8 flex items-center justify-center hover:scale-110 transition-all text-[#ffe3f1]/90 hover:text-white">
                    <SkipForward size={18} />
                  </button>
                  
                  <div className="relative inline-flex" onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={() => setShowVolumeControl(!showVolumeControl)} 
                      className="tap-area w-8 h-8 flex items-center justify-center hover:scale-110 transition-all hover:text-white text-[#ffe3f1]/90"
                    >
                      {volume === 0 ? <VolumeX size={18} /> : volume < 50 ? <Volume1 size={18} /> : <Volume2 size={18} />}
                    </button>
                    
                    {showVolumeControl && (
                      <div 
                        className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-3 flex flex-col items-center gap-2 p-2 rounded-lg"
                        style={{ 
                          background: 'rgba(255, 220, 235, 0.04)',
                          backdropFilter: 'blur(6px)',
                          WebkitBackdropFilter: 'blur(6px)',
                          border: '1px solid rgba(255, 200, 220, 0.08)',
                          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
                        }}
                      >
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={volume}
                          onChange={(e) => handleVolumeChange(Number(e.target.value))}
                          className="w-24 h-1 rounded-full cursor-pointer"
                          style={{ 
                            appearance: 'none', 
                            background: 'rgba(255, 227, 241, 0.15)',
                            outline: 'none' 
                          }}
                        />
                        <span className="text-xs font-semibold text-[#ffe3f1]">{volume}%</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 border-b pb-2 bg-white/0" style={{ borderColor: 'rgba(255, 255, 255, 0.04)' }}>
              <input
                className="flex-1 bg-transparent text-xs outline-none text-[#ffe3f1] placeholder:text-[#ffe3f1]/70"
                style={{ fontFamily: 'var(--font-body)' }}
                placeholder="Dán link YouTube vào đây..."
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTrack()}
              />
              <motion.button
                onClick={addTrack}
                disabled={isLoading}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="tap-area w-8 h-8 rounded-full flex items-center justify-center bg-white/5 text-[#ffe3f1] hover:bg-white/15"
              >
                <Plus size={14} />
              </motion.button>
            </div>

            <div className="flex flex-col gap-1 max-h-32 overflow-y-auto no-scrollbar">
              {tracks.length === 0 && (
                <p className="text-xs text-center py-3 text-[#ffe3f1]/70">Chưa có bài nào...</p>
              )}
              {tracks.map((track, idx) => (
                <div
                  key={track.id + idx}
                  className="group flex items-center gap-2 rounded-lg px-2 py-1.5 cursor-pointer transition-colors hover:bg-white/5"
                  style={{ background: idx === currentIdx ? 'rgba(255, 255, 255, 0.04)' : 'transparent' }}
                  onClick={() => playTrack(idx)}
                >
                  <span style={{ width: 10, flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                    {idx === currentIdx && isPlaying ? (
                      <BeatBars />
                    ) : idx === currentIdx ? (
                      <div style={{ width: 5, height: 5, borderRadius: '50%', background: 'hsl(330, 100%, 85%)', boxShadow: '0 0 4px hsl(330, 100%, 85%)' }} />
                    ) : null}
                  </span>
                  <span className="flex-1 text-xs truncate text-[#ffe3f1]/80 group-hover:text-white">{track.title}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeTrack(idx); }}
                    className="tap-area w-7 h-7 sm:w-6 sm:h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200
                      bg-transparent text-[#ffe3f1]/70 shadow-none
                      active:bg-pink-400/15 active:text-white active:shadow-[0_0_12px_rgba(244,114,182,0.35)]
                      sm:bg-transparent sm:text-[#ffe3f1]/70 sm:opacity-0 sm:group-hover:opacity-100 sm:shadow-none
                      hover:sm:bg-pink-400/15 hover:sm:text-white hover:sm:shadow-[0_0_12px_rgba(244,114,182,0.35)]
                      hover:scale-110 active:scale-95"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
