'use client'

import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { MEMORIES, GREETING_LINES, getFallbackImage } from '@/data/showroom-data'
import { asset } from '@/lib/asset'
import { createTrack, type Track } from '@/lib/audio/background'
import { useTypewriter } from '@/hooks/useTypewriter'
import { bookPoint } from '@/lib/book-light'
import { seededRandom } from '@/lib/random'
import { hasSeenGreeting, markGreetingSeen } from '@/lib/greeting-seen'
import { GLASS, GLASS_PILL } from './glass'
import StarSkyView from './StarSkyView'

type ViewPhase = 'greeting' | 'starsky'

function PreloadedImage({
  src,
  alt,
  fallbackIdx,
  className,
  style,
  objectFit = 'cover',
  imgStyle,
}: {
  src: string
  alt: string
  fallbackIdx: number
  className?: string
  style?: React.CSSProperties
  objectFit?: 'cover' | 'contain' | 'fill'
  imgStyle?: React.CSSProperties
}) {
  const [imageSrc, setImageSrc] = useState(src)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setImageSrc(src)
  }, [src])

  return (
    <div className={className} style={{ ...style, position: 'relative', overflow: 'hidden' }}>
      {!loaded && (
        <div
          className="absolute inset-0 animate-pulse"
          style={{
            background: 'linear-gradient(135deg, rgba(80,40,90,0.45) 0%, rgba(50,25,70,0.45) 100%)',
            borderRadius: 'inherit',
          }}
        />
      )}
      <img
        src={imageSrc}
        alt={alt}
        loading="eager"
        style={{
          width: '100%',
          height: '100%',
          objectFit: objectFit,
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.4s ease',
          ...imgStyle,
        }}
        onLoad={() => setLoaded(true)}
        onError={() => setImageSrc(getFallbackImage(fallbackIdx))}
      />
    </div>
  )
}

function PhotoCarousel3D({ activeIndex }: { activeIndex: number }) {
  const rotationRef = useRef(0)
  const [rotation, setRotation] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  
  const dragStartXRef = useRef(0)
  const dragStartRotationRef = useRef(0)
  const velocityRef = useRef(0)
  
  const lastXRef = useRef(0)
  const lastTimeRef = useRef(0)

  const photos = MEMORIES
  const DISPLAY_COUNT = Math.min(18, photos.length)
  const angleStep = 360 / DISPLAY_COUNT
  const radius = typeof window !== 'undefined' ? Math.min(260, window.innerWidth * 0.32) : 260

  useEffect(() => {
    let frame: number
    let lastTime = performance.now()
    const animate = (now: number) => {
      const dt = Math.min(now - lastTime, 50)
      lastTime = now
      if (!isDragging) {
        rotationRef.current += (0.08 * (dt / 16.67)) + velocityRef.current
        velocityRef.current *= 0.96 
        if (Math.abs(velocityRef.current) < 0.01) velocityRef.current = 0
      }
      setRotation(rotationRef.current)
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [isDragging])

  const getFrontIndex = useCallback(() => {
    let closestIdx = 0
    let smallestAngleDiff = 180
    for (let i = 0; i < DISPLAY_COUNT; i++) {
      const photoWorldAngle = (angleStep * i + rotation) % 360
      const normalizedAngle = (photoWorldAngle + 360) % 360
      let angleDiff = normalizedAngle
      if (angleDiff > 180) angleDiff = 360 - angleDiff
      if (angleDiff < smallestAngleDiff) {
        smallestAngleDiff = angleDiff
        closestIdx = i
      }
    }
    return closestIdx
  }, [rotation, DISPLAY_COUNT, angleStep])

  const frontIndex = getFrontIndex()

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
    dragStartXRef.current = e.clientX
    dragStartRotationRef.current = rotationRef.current
    lastXRef.current = e.clientX
    lastTimeRef.current = performance.now()
    velocityRef.current = 0
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    e.preventDefault()
    e.stopPropagation()
    const currentX = e.clientX
    const now = performance.now()
    const dt = Math.max(now - lastTimeRef.current, 1)
    const dragDist = currentX - dragStartXRef.current
    const rotationDelta = (dragDist / 220) * angleStep 
    rotationRef.current = dragStartRotationRef.current + rotationDelta
    setRotation(rotationRef.current)
    const deltaX = currentX - lastXRef.current
    const deltaRotation = (deltaX / 220) * angleStep
    velocityRef.current = (deltaRotation / dt) * 16.67
    lastXRef.current = currentX
    lastTimeRef.current = now
  }

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!isDragging) return
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const now = performance.now()
    if (now - lastTimeRef.current > 100) {
      velocityRef.current = 0
    } else {
      velocityRef.current = Math.max(-12, Math.min(12, velocityRef.current))
    }
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation()
    setIsDragging(true)
    
    const touchX = e.touches[0].clientX
    dragStartXRef.current = touchX
    dragStartRotationRef.current = rotationRef.current
    lastXRef.current = touchX
    lastTimeRef.current = performance.now()
    velocityRef.current = 0
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    if (e.cancelable) e.preventDefault()
    e.stopPropagation()
    
    const touchX = e.touches[0].clientX
    const now = performance.now()
    const dt = Math.max(now - lastTimeRef.current, 1)
    
    const dragDist = touchX - dragStartXRef.current
    const rotationDelta = (dragDist / 220) * angleStep 
    rotationRef.current = dragStartRotationRef.current + rotationDelta
    setRotation(rotationRef.current)
    
    const deltaX = touchX - lastXRef.current
    const deltaRotation = (deltaX / 220) * angleStep
    velocityRef.current = (deltaRotation / dt) * 16.67
    
    lastXRef.current = touchX
    lastTimeRef.current = now
  }

  const handleTouchEnd = () => {
    if (!isDragging) return
    setIsDragging(false)
    const now = performance.now()
    if (now - lastTimeRef.current > 100) {
      velocityRef.current = 0
    } else {
      velocityRef.current = Math.max(-12, Math.min(12, velocityRef.current))
    }
  }

  const isMoving = isDragging || Math.abs(velocityRef.current) > 0.05

  return (
    <div
      className="relative"
      style={{
        width: '100%',
        height: '38vh',
        minHeight: 240,
        maxHeight: 380,
        perspective: 1100,
        perspectiveOrigin: '50% 50%',
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      } as any}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateY(${rotation}deg)`,
          pointerEvents: isDragging ? 'none' : 'auto',
        }}
      >
        {Array.from({ length: DISPLAY_COUNT }).map((_, idx) => {
          const angle = angleStep * idx
          const isFront = idx === frontIndex

          let diff = (-rotation - (-angle)) % 360
          if (diff > 180) diff -= 360
          if (diff < -180) diff += 360

          const targetRotateY = isFront ? (-angle + diff) : -angle
          
          const extraRadius = isFront ? 85 : 0
          const currentRadius = radius + extraRadius
          
          const rad = (angle * Math.PI) / 180
          const x = Math.sin(rad) * currentRadius
          const z = Math.cos(rad) * currentRadius

          let distanceFromFront = Math.abs(idx - frontIndex)
          if (distanceFromFront > DISPLAY_COUNT / 2) {
            distanceFromFront = DISPLAY_COUNT - distanceFromFront
          }
          const zIndex = DISPLAY_COUNT - distanceFromFront

          const totalShift = Math.round(-rotation / angleStep)
          const frontPhotoIdx = ((totalShift % photos.length) + photos.length) % photos.length
          
          let normAngle = (angleStep * idx + rotation) % 360
          if (normAngle > 180) normAngle -= 360
          if (normAngle < -180) normAngle += 360
          
          const stepsFromFront = Math.round(normAngle / angleStep)
          const photoIdx = ((frontPhotoIdx + stepsFromFront) % photos.length + photos.length) % photos.length
          const photo = photos[photoIdx]

          return (
            <div
              key={idx}
              className="absolute"
              style={{
                transform: `translateX(${x}px) translateZ(${z}px) rotateY(${targetRotateY}deg)`,
                transformStyle: 'preserve-3d',
                transition: isMoving ? 'none' : 'transform 0.4s ease-out', 
                zIndex: zIndex,
              }}
            >
              <div
                style={{
                  width: isFront ? 130 : 90,
                  height: isFront ? 170 : 118,
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: isFront
                    ? '2px solid rgba(255,200,230,0.8)'
                    : '1.5px solid rgba(255,200,230,0.2)',
                  boxShadow: isFront
                    ? '0 0 32px rgba(255,200,225,0.55)'
                    : 'none',
                  background: 'rgba(40,20,40,0.6)',
                  transition: 'width 0.4s ease, height 0.4s ease, box-shadow 0.4s ease, border 0.4s ease, filter 0.4s ease',
                  filter: isFront ? 'none' : 'brightness(0.6)',
                }}
              >
                <PreloadedImage
                  src={photo.image}
                  alt={photo.caption}
                  fallbackIdx={photoIdx}
                  style={{ width: '100%', height: '100%' }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const VISIBLE_LINE_COUNT = 2
const CHAR_SPEED = 58
const LINE_PAUSE = 900
const LAST_LINE_PAUSE = 2100

function GreetingText({ text, onDone }: { text: string; onDone: () => void }) {
  const { shown, done } = useTypewriter(text, { speed: CHAR_SPEED, onDone })
  return (
    <>
      {shown}
      {!done && (
        <motion.span
          animate={{ opacity: [1, 0] }}
          transition={{ duration: 0.42, repeat: Infinity }}
          className="inline-block w-0.5 h-5 ml-1 align-middle"
          style={{ background: 'hsl(320 50% 72%)' }}
        />
      )}
    </>
  )
}

function GreetingView({
  onComplete,
  onBack,
}: {
  onComplete: () => void
  onBack: () => void
}) {
  const [lineIdx, setLineIdx] = useState(0)
  const [lineTyped, setLineTyped] = useState(GREETING_LINES.length === 0)
  const [done, setDone] = useState(false)
  const firstVisible = Math.max(0, lineIdx + 1 - VISIBLE_LINE_COUNT)
  const visibleLines = GREETING_LINES.slice(firstVisible, lineIdx + 1)

  useEffect(() => {
    if (!lineTyped) return
    const isLastLine = lineIdx >= GREETING_LINES.length - 1
    const timer = setTimeout(
      () => {
        if (isLastLine) {
          setDone(true)
          markGreetingSeen()
        } else {
          setLineTyped(false)
          setLineIdx(lineIdx + 1)
        }
      },
      isLastLine ? LAST_LINE_PAUSE : LINE_PAUSE
    )
    return () => clearTimeout(timer)
  }, [lineTyped, lineIdx])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden"
    >
      <StarField count={300} seed={55} />

      <motion.button
        onClick={(e) => {
          e.preventDefault()
          onBack()
        }}
        whileHover={{ x: -3 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="absolute top-6 left-6 flex items-center gap-2"
        style={{ ...GLASS_PILL, zIndex: 50 }}
      >
        <ArrowLeft size={14} />
        <span>Trở về</span>
      </motion.button>

      <div className="w-full mb-10 flex-shrink-0">
        <PhotoCarousel3D activeIndex={lineIdx % MEMORIES.length} />
      </div>

      <div
        className="relative z-10 flex flex-col items-center justify-end px-6"
        style={{ minHeight: 130, maxWidth: 580, width: '100%' }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {visibleLines.map((line, i) => {
            const idx = firstVisible + i
            const isLatest = idx === lineIdx

            return (
              <motion.p
                key={idx}
                layout
                initial={{ opacity: 0, y: 32, filter: 'blur(4px)' }}
                animate={{ 
                  opacity: isLatest ? 1 : 0.35, 
                  y: 0, 
                  filter: 'blur(0px)' 
                }}
                exit={{
                  opacity: 0,
                  y: -28,
                  filter: 'blur(3px)',
                  transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1] },
                }}
                transition={{ 
                  opacity: { duration: 0.4 },
                  layout: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                  default: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
                }}
                className="text-center w-full"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(1.3rem, 4.5vw, 1.95rem)',
                  color: 'hsl(318 40% 88%)',
                  lineHeight: 1.5,
                  textShadow: isLatest 
                    ? '0 2px 20px rgba(200,100,160,0.35)' 
                    : '0 1px 10px rgba(200,100,160,0.15)',
                  marginBottom: '0.55rem',
                }}
              >
                <GreetingText text={line} onDone={() => setLineTyped(true)} />
              </motion.p>
            )
          })}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {done && (
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={() => onComplete()}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="mt-8 px-8 py-2.5 rounded-full cursor-pointer"
            style={{
              ...GLASS,
              fontFamily: 'var(--font-body)',
              fontSize: '0.85rem',
              letterSpacing: '0.05em',
            }}
          >
            Vào bầu trời sao
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function StarField({ count, seed }: { count: number; seed: number }) {
  const stars = useMemo(() => {
    if (typeof window === 'undefined') return []
    const rand = seededRandom(seed)
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: rand() * 100,
      y: rand() * 100,
      size: 0.4 + rand() * 2.1,
      opacity: 0.18 + rand() * 0.52,
    }))
  }, [count, seed])

  const origin = bookPoint(window.innerWidth, window.innerHeight)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.25 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1.6, ease: 'easeOut' }}
      style={{ transformOrigin: `${origin.x}px ${origin.y}px` }}
      className="absolute inset-0 pointer-events-none"
    >
      {stars.map((s) => (
        <div
          key={s.id}
          className="absolute rounded-full"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            background: `rgba(255, 244, 224, ${s.opacity})`,
          }}
        />
      ))}
    </motion.div>
  )
}

const AMBIENT_MUSIC_URL = asset('/assets/snd/music.mp3')
const AMBIENT_FADE_MS = 1200
function useAmbientMusic() {
  const trackRef = useRef<Track | null>(null)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const track = createTrack(AMBIENT_MUSIC_URL, { loop: true })
    trackRef.current = track
    track.fadeIn(AMBIENT_FADE_MS)
    return () => track.stop()
  }, [])

  const toggleMute = () => {
    trackRef.current?.setMuted(!muted)
    setMuted(!muted)
  }

  return { muted, toggleMute }
}

export default function Showroom({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<ViewPhase>(() => (hasSeenGreeting() ? 'starsky' : 'greeting'))
  const { muted, toggleMute } = useAmbientMusic()

  const handleGreetingComplete = () => {
    setPhase('starsky')
  }

  const handleReplayGreeting = () => {
    setPhase('greeting')
  }

  return (
    <div data-scene="showroom" className="fixed inset-0" style={{ background: 'var(--dusk)' }}>
      <AnimatePresence mode="wait">
        {phase === 'greeting' ? (
          <GreetingView
            key="greeting"
            onComplete={handleGreetingComplete}
            onBack={onBack}
          />
        ) : (
          <StarSkyView
            key="starsky"
            onBack={onBack}
            onReplayGreeting={handleReplayGreeting}
            onToggleMute={toggleMute}
            musicMuted={muted}
          />
        )}
      </AnimatePresence>
    </div>
  )
}