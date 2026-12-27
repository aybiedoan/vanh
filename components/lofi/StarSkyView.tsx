'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Play, Volume2, VolumeX, X } from 'lucide-react'
import { MEMORIES, getFallbackImage } from '@/data/showroom-data'
import { useTypewriter } from '@/hooks/useTypewriter'
import { bookPoint, farthestCorner } from '@/lib/book-light'
import { isOccasion } from '@/lib/occasions'
import { seededRandom } from '@/lib/random'
import { readSeenPhotos, saveSeenPhotos } from '@/lib/seen-photos'
import { STAR_HIT, layoutStars, nearestStars, type Star } from '@/lib/star-layout'
import { GLASS, GLASS_PILL } from './glass'
import HeartOfStars from './HeartOfStars'

const STAR_SPREAD_SEC = 0.7
/** Ánh trắng, kem, hồng, tím nhạt. */
const STAR_TINTS = ['255 255 255', '255 238 214', '255 214 232', '230 218 255']
const SEEN_TINT = '255 206 120'
const PREVIEW = { width: 120, height: 150, gap: 24, edge: 8 }
const SWIPE_PX = 60
/** Chờ ảnh cuối thu về ngôi sao rồi trái tim mới bắt đầu. */
const HEART_WAIT_MS = 700

const PINK_GLASS: React.CSSProperties = {
  background: 'rgba(255, 236, 243, 0.72)',
  border: '1px solid rgba(255, 255, 255, 0.6)',
  color: '#6b2f52',
}

type OpenPhoto = { idx: number; src: string; direction: -1 | 0 | 1 }

/** Trả về địa chỉ ảnh khi ảnh đã sẵn sàng để vẽ, hoặc ảnh thay thế nếu tải hỏng. */
async function loadPhoto(idx: number): Promise<string> {
  const img = new window.Image()
  img.src = MEMORIES[idx].image
  try {
    await img.decode()
    return MEMORIES[idx].image
  } catch (err) {
    console.warn(`Không tải được ảnh ${MEMORIES[idx].image}:`, err)
    return getFallbackImage(idx)
  }
}

const wrap = (idx: number) => (idx + MEMORIES.length) % MEMORIES.length

export default function StarSkyView({
  onBack,
  onReplayGreeting,
  onToggleMute,
  musicMuted,
}: {
  onBack: () => void
  onReplayGreeting: () => void
  onToggleMute: () => void
  musicMuted: boolean
}) {
  const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }))
  const [hovered, setHovered] = useState<number | null>(null)
  const [loading, setLoading] = useState<number | null>(null)
  const [photo, setPhoto] = useState<OpenPhoto | null>(null)
  const [seen, setSeen] = useState(readSeenPhotos)
  const [heart, setHeart] = useState<'soon' | 'shown' | null>(null)
  const skyRef = useRef<HTMLDivElement>(null)
  const wanted = useRef<number | null>(null)
  const returnTo = useRef<number | null>(null)
  const returning = useRef(false)

  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const stars = useMemo(() => layoutStars(MEMORIES.length, size.width, size.height), [size])
  const book = bookPoint(size.width, size.height)
  const reach = farthestCorner(size.width, size.height, book)
  const complete = MEMORIES.every((m) => seen.includes(m.image))
  const wasComplete = useRef(complete)
  const inviting = seen.length === 0 ? nearestStars(stars, book, 1)[0] : null

  const open = useCallback(async (idx: number, direction: OpenPhoto['direction'] = 0) => {
    wanted.current = idx
    setLoading(idx)
    const src = await loadPhoto(idx)
    if (wanted.current !== idx) return
    setLoading(null)
    setHovered(null)
    setPhoto({ idx, src, direction })
    setHeart((h) => (h === 'shown' ? 'soon' : h))
    setSeen((prev) => (prev.includes(MEMORIES[idx].image) ? prev : [...prev, MEMORIES[idx].image]))
    loadPhoto(wrap(idx + 1))
    loadPhoto(wrap(idx - 1))
  }, [])

  const step = useCallback((direction: -1 | 1) => {
    if (wanted.current !== null) open(wrap(wanted.current + direction), direction)
  }, [open])

  const close = useCallback(() => {
    wanted.current = null
    setLoading(null)
    setPhoto(null)
  }, [])

  useEffect(() => () => { wanted.current = null }, [])

  useEffect(() => {
    if (seen.length > 0) saveSeenPhotos(seen)
  }, [seen])

  useEffect(() => {
    if (photo) {
      returnTo.current = photo.idx
    } else if (returnTo.current !== null) {
      returning.current = true
      skyRef.current?.querySelectorAll<HTMLElement>('[data-star]')[returnTo.current]?.focus({ preventScroll: true })
      returning.current = false
      returnTo.current = null
    }
  }, [photo])

  const isOpen = photo !== null
  const heartShown = heart === 'shown'

  useEffect(() => {
    if (complete && !wasComplete.current) setHeart('soon')
    wasComplete.current = complete
  }, [complete])

  useEffect(() => {
    if (heart !== 'soon' || isOpen) return
    const id = setTimeout(() => {
      setHovered(null)
      setHeart('shown')
    }, HEART_WAIT_MS)
    return () => clearTimeout(id)
  }, [heart, isOpen])

  const endHeart = useCallback(() => setHeart(null), [])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, close, step])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 overflow-hidden"
    >
      <div ref={skyRef} inert={isOpen}>
        <DistantStars width={size.width} height={size.height} />
        {hovered !== null && <Constellation stars={stars} from={hovered} />}

        <div
          inert={heartShown}
          className="transition-opacity duration-300"
          style={{ opacity: heartShown ? 0 : 1 }}
        >
          {stars.map((star, idx) => (
            <StarButton
              key={idx}
              star={star}
              label={MEMORIES[idx].caption}
              seen={seen.includes(MEMORIES[idx].image)}
              active={hovered === idx || loading === idx}
              inviting={inviting === idx}
              twinkleDelay={(idx * 0.7) % 4}
              appearDelay={(Math.hypot(star.x - book.x, star.y - book.y) / reach) * STAR_SPREAD_SEC}
              onHover={(on) => { if (!returning.current) setHovered(on ? idx : null) }}
              onOpen={() => open(idx)}
            />
          ))}
        </div>

        <AnimatePresence>
          {heartShown && (
            <HeartOfStars key="heart" stars={stars} width={size.width} height={size.height} onDone={endHeart} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {hovered !== null && !isOpen && <Preview key={hovered} idx={hovered} star={stars[hovered]} sky={size} />}
        </AnimatePresence>

        <motion.button
          onClick={onBack}
          whileHover={{ x: -3 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="absolute top-6 left-6 flex items-center gap-2"
          style={{ ...GLASS_PILL, zIndex: 50 }}
        >
          <ArrowLeft size={14} />
          <span>Trở về</span>
        </motion.button>

        <div className="absolute top-6 right-6 flex items-center gap-2" style={{ zIndex: 50 }}>
          {complete && (
            <motion.button
              onClick={() => { setHovered(null); setHeart(heartShown ? null : 'shown') }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              aria-label="Xếp sao thành trái tim"
              className="flex items-center justify-center"
              style={{ width: 38, height: 38, borderRadius: '50%', ...GLASS }}
            >
              <Heart size={15} />
            </motion.button>
          )}
          <motion.button
            onClick={onToggleMute}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            aria-label={musicMuted ? 'Bật nhạc' : 'Tắt nhạc'}
            className="flex items-center justify-center"
            style={{ width: 38, height: 38, borderRadius: '50%', ...GLASS }}
          >
            {musicMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </motion.button>

          {isOccasion('greeting') && (
            <motion.button
              onClick={onReplayGreeting}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="flex items-center gap-2"
              style={GLASS_PILL}
            >
              <Play size={13} />
              <span>Xem lời chúc</span>
            </motion.button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {photo && <PhotoView key="photo" photo={photo} star={stars[photo.idx]} sky={size} onStep={step} onClose={close} />}
      </AnimatePresence>
    </motion.div>
  )
}

function DistantStars({ width, height }: { width: number; height: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const ratio = window.devicePixelRatio
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.scale(ratio, ratio)
    const rand = seededRandom(42)
    for (let i = 0; i < 300; i++) {
      ctx.beginPath()
      ctx.arc(rand() * width, rand() * height, 0.2 + rand() * 1.1, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 244, 224, ${0.2 + rand() * 0.55})`
      ctx.fill()
    }
  }, [width, height])

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
}

function Constellation({ stars, from }: { stars: Star[]; from: number }) {
  const a = stars[from]
  return (
    <svg aria-hidden className="absolute inset-0 w-full h-full pointer-events-none">
      {nearestStars(stars, a, 3).map((i) => (
        <line key={i} x1={a.x} y1={a.y} x2={stars[i].x} y2={stars[i].y} stroke="rgba(255, 200, 228, 0.45)" />
      ))}
    </svg>
  )
}

function StarButton({
  star,
  label,
  seen,
  active,
  inviting,
  twinkleDelay,
  appearDelay,
  onHover,
  onOpen,
}: {
  star: Star
  label: string
  seen: boolean
  active: boolean
  inviting: boolean
  twinkleDelay: number
  appearDelay: number
  onHover: (on: boolean) => void
  onOpen: () => void
}) {
  const tint = seen ? SEEN_TINT : STAR_TINTS[Math.floor(star.tint * STAR_TINTS.length)]
  const core = 3.6 + star.magnitude * 3.4
  const halo = core * 7
  const ray = star.bright ? 20 + star.magnitude * 44 : 40
  const lit = active || inviting
  return (
    <motion.button
      data-star
      aria-label={`${seen ? 'Đã xem' : 'Mở ảnh'}: ${label}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: appearDelay }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') onHover(true) }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') onHover(false) }}
      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onHover(true) }}
      onBlur={() => onHover(false)}
      onClick={onOpen}
      className="absolute flex items-center justify-center rounded-full cursor-pointer"
      style={{
        left: star.x - STAR_HIT / 2,
        top: star.y - STAR_HIT / 2,
        width: STAR_HIT,
        height: STAR_HIT,
        touchAction: 'manipulation',
      }}
    >
      <span
        className="relative block transition-transform duration-300"
        style={{ width: halo, height: halo, transform: `scale(${inviting ? 2.1 : active ? 1.5 : 1})` }}
      >
        <span
          className={`absolute inset-0 ${inviting ? 'star-invite' : active ? '' : 'star-twinkle'}`}
          style={{ animationDelay: `-${twinkleDelay}s` }}
        >
          <span
            className="absolute inset-0 rounded-full"
            style={{
              background: `radial-gradient(circle, rgb(${tint} / 0.6) 0%, rgb(${tint} / 0.2) 28%, rgb(${tint} / 0.06) 50%, transparent 70%)`,
            }}
          />
          <span
            className="absolute rounded-full"
            style={{
              inset: (halo - core) / 2,
              background: seen ? '#ffe9bd' : '#ffffff',
              boxShadow: `0 0 ${core}px rgb(${tint})`,
            }}
          />
          <span
            className="absolute inset-0 transition duration-300"
            style={{ opacity: star.bright || lit ? 1 : 0, transform: `scale(${star.bright || lit ? 1 : 0.2})` }}
          >
            <Ray width={ray} height={1} toward="to right" tint={tint} />
            <Ray width={1} height={ray * 1.25} toward="to bottom" tint={tint} />
          </span>
        </span>
      </span>
    </motion.button>
  )
}

function Ray({ width, height, toward, tint }: { width: number; height: number; toward: string; tint: string }) {
  return (
    <span
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{ width, height, background: `linear-gradient(${toward}, transparent, rgb(${tint} / 0.9), transparent)` }}
    />
  )
}

function Preview({ idx, star, sky }: { idx: number; star: Star; sky: { width: number; height: number } }) {
  const { width, height, gap, edge } = PREVIEW
  const fitsRight = star.x + gap + width + edge <= sky.width
  return (
    <motion.img
      src={MEMORIES[idx].image}
      alt=""
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.2 }}
      className="absolute object-cover pointer-events-none"
      style={{
        width,
        height,
        left: fitsRight ? star.x + gap : star.x - gap - width,
        top: Math.min(Math.max(star.y - height / 2, edge), sky.height - height - edge),
        borderRadius: 10,
        background: GLASS.background,
        border: GLASS.border,
        zIndex: 30,
      }}
    />
  )
}

function PhotoView({
  photo,
  star,
  sky,
  onStep,
  onClose,
}: {
  photo: OpenPhoto
  star: Star
  sky: { width: number; height: number }
  onStep: (direction: -1 | 1) => void
  onClose: () => void
}) {
  const dragged = useRef(false)
  const { caption } = MEMORIES[photo.idx]
  const atStar = { x: star.x - sky.width / 2, y: star.y - sky.height / 2, scale: 0.05, opacity: 0 }
  const arrow = 'flex items-center justify-center w-11 h-11 rounded-full cursor-pointer md:absolute md:top-1/2 md:-translate-y-1/2'

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={caption}
      className="fixed inset-0 flex flex-col items-center justify-center gap-3 md:gap-2 overflow-hidden"
      style={{ zIndex: 100 }}
      animate={{ pointerEvents: 'auto' }}
      exit={{ pointerEvents: 'none', transition: { duration: 0 } }}
      onPointerDownCapture={() => { dragged.current = false }}
      onClick={() => { if (!dragged.current) onClose() }}
    >
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { delay: 0.25, duration: 0.3 } }}
        transition={{ duration: 0.4 }}
        className="absolute inset-0 -z-10"
        style={{
          background: 'radial-gradient(ellipse at 50% 45%, rgba(255,214,228,0.42) 0%, rgba(255,190,212,0.24) 100%)',
          backdropFilter: 'blur(7px)',
        }}
      />

      <motion.div
        initial={atStar}
        animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
        exit={{
          ...atStar,
          transition: { duration: 0.45, ease: [0.5, 0, 0.5, 1], opacity: { delay: 0.3, duration: 0.15 } },
        }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], opacity: { duration: 0.2 } }}
        className="relative"
        onClick={(e) => e.stopPropagation()}
      >
        <motion.div
          key={photo.idx}
          initial={photo.direction ? { x: photo.direction * 70, opacity: 0 } : false}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.5}
          onDragStart={() => { dragged.current = true }}
          onDragEnd={(_, { offset }) => {
            if (Math.abs(offset.x) > SWIPE_PX) onStep(offset.x < 0 ? 1 : -1)
          }}
          className="mx-4 p-5 text-center w-fit max-w-[calc(100vw-32px)] sm:max-w-[460px] flex flex-col items-center"
          style={{ ...PINK_GLASS, borderRadius: 22 }}
        >
          <img
            src={photo.src}
            alt={caption}
            draggable={false}
            className="max-w-full max-h-[min(62vh,calc(100dvh-260px))] md:max-h-[min(62vh,calc(100dvh-180px))]"
            style={{ borderRadius: 14 }}
          />
          <p
            className="mt-4 w-full"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.3rem, 3.8vw, 1.6rem)',
              lineHeight: 1.4,
              wordBreak: 'break-word',
            }}
          >
            <Caption text={caption} />
          </p>
        </motion.div>

        <button
          autoFocus
          onClick={onClose}
          aria-label="Đóng ảnh"
          className="absolute top-1 right-5 w-11 h-11 flex items-center justify-center rounded-full cursor-pointer"
          style={PINK_GLASS}
        >
          <X size={16} />
        </button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        transition={{ delay: 0.35, duration: 0.3 }}
        className="flex items-center gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={() => onStep(-1)} aria-label="Ảnh trước" className={`${arrow} md:left-6`} style={PINK_GLASS}>
          <ChevronLeft size={20} />
        </button>
        <span className="relative text-sm tabular-nums" style={{ fontFamily: 'var(--font-body)', color: '#5b2747' }}>
          {photo.idx + 1} / {MEMORIES.length}
        </span>
        <button onClick={() => onStep(1)} aria-label="Ảnh sau" className={`${arrow} md:right-6`} style={PINK_GLASS}>
          <ChevronRight size={20} />
        </button>
      </motion.div>
    </motion.div>
  )
}

/** Phần chưa gõ vẫn giữ chỗ để khung ảnh không giật khi chữ xuống dòng. */
function Caption({ text }: { text: string }) {
  const { shown } = useTypewriter(text, { speed: 40, delay: 380 })
  return (
    <>
      <span aria-hidden>
        {shown}
        <span className="opacity-0">{text.slice(shown.length)}</span>
      </span>
      <span className="sr-only">{text}</span>
    </>
  )
}
