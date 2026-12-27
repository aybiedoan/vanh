'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { TreePine, X } from 'lucide-react'
import { MEMORIES } from '@/data/showroom-data'
import { asset } from '@/lib/asset'
import { BAUBLES, GLASS_GREETING, GLASS_OPENING, LETTER, LETTER_ENDING, baubleRadius, treeBox } from '@/lib/christmas'
import { GREETING_MS, TREE_MS, createChristmasScene, type ChristmasScene, type GlassPhase } from '@/lib/christmas-scene'
import { isOccasion } from '@/lib/occasions'
import CornerButton from './CornerButton'

const HINT_DELAY_MS = 5200
const HINT_AGAIN_MS = 1600
/** Từ thư quay lại thì cây đã có sẵn, chỉ chờ sương tan. */
const TREE_AGAIN_MS = 1900
/** Để lời chào trên kính đứng yên một nhịp rồi thư mới hiện. */
const LETTER_WAIT_MS = 1800
const HIT = 52

const PAPER: React.CSSProperties = {
  background: 'rgba(255, 240, 245, 0.94)',
  border: '1px solid #fff',
  borderRadius: 22,
  color: '#5b2747',
}
const PILL = 'min-h-11 px-5 rounded-full cursor-pointer outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#7a2752]'
const LAYER = 'absolute inset-0 w-full h-full'

/** Đưa tiêu điểm vào thư mà không cuộn, để thư luôn mở từ dòng đầu. */
const focusLetter = (el: HTMLElement | null) => el?.focus({ preventScroll: true })

function ChristmasScreen({ onClose }: { onClose: () => void }) {
  const still = useReducedMotion() ?? false
  const videoRef = useRef<HTMLVideoElement>(null)
  const sceneRef = useRef<HTMLCanvasElement>(null)
  const fogRef = useRef<HTMLCanvasElement>(null)
  const inkRef = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ChristmasScene | null>(null)
  const wiping = useRef(false)
  const treeGrown = useRef(false)
  const [phase, setPhase] = useState<GlassPhase>('fog')
  const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }))
  const [hint, setHint] = useState<string | null>(null)
  const [treeReady, setTreeReady] = useState(false)
  const [photo, setPhoto] = useState<number | null>(null)
  const [seen, setSeen] = useState<number[]>([])
  const [letter, setLetter] = useState(false)
  const hintTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (!videoRef.current || !sceneRef.current || !fogRef.current || !inkRef.current) return
    const scene = createChristmasScene({
      video: videoRef.current,
      scene: sceneRef.current,
      fog: fogRef.current,
      ink: inkRef.current,
      still,
      onCleared: () => setPhase('clear'),
    })
    engine.current = scene
    if (still) videoRef.current.pause()
    hintTimer.current = setTimeout(() => setHint('Lấy tay lau kính đi nè'), still ? 0 : HINT_DELAY_MS)
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => {
      scene.destroy()
      clearTimeout(hintTimer.current)
      window.removeEventListener('resize', onResize)
    }
  }, [still])

  useEffect(() => {
    if (phase === 'fog') return
    clearTimeout(hintTimer.current)
    setHint(null)
    setTreeReady(false)
    const id = phase === 'clear'
      ? setTimeout(() => {
          treeGrown.current = true
          setTreeReady(true)
        }, still ? 0 : treeGrown.current ? TREE_AGAIN_MS : TREE_MS)
      : setTimeout(() => setLetter(true), (still ? 0 : GREETING_MS) + LETTER_WAIT_MS)
    return () => clearTimeout(id)
  }, [phase, still])

  useEffect(() => { engine.current?.setSeen(seen.length) }, [seen])

  const go = useCallback((next: GlassPhase) => {
    engine.current?.setPhase(next)
    setPhase(next)
  }, [])

  const backToTree = useCallback(() => {
    setLetter(false)
    go('clear')
  }, [go])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (photo !== null) setPhoto(null)
      else if (letter) backToTree()
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [photo, letter, backToTree, onClose])

  const onDown = (e: React.PointerEvent) => {
    wiping.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    clearTimeout(hintTimer.current)
    setHint(null)
    engine.current?.wipeTo(e.clientX, e.clientY)
  }
  const onMove = (e: React.PointerEvent) => {
    if (wiping.current) engine.current?.wipeTo(e.clientX, e.clientY)
  }
  const onUp = () => {
    if (!wiping.current) return
    wiping.current = false
    engine.current?.lift()
    if (phase === 'fog') hintTimer.current = setTimeout(() => setHint('Còn sương kìa, lau tiếp đi'), HINT_AGAIN_MS)
  }

  const tree = treeBox(size.width, size.height)
  const hit = (x: number, y: number, d = HIT): React.CSSProperties => ({ width: d, height: d, left: x - d / 2, top: y - d / 2 })
  /** Đủ rộng để quả châu đung đưa vẫn nằm trong vùng chạm. */
  const baubleHit = Math.max(HIT, baubleRadius(tree) * 3.1)
  const opened = photo === null ? null : MEMORIES.find((m) => m.image === BAUBLES[photo].image)

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Ô cửa sổ Giáng Sinh"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: still ? 0.2 : 0.6 }}
      className="fixed inset-0 overflow-hidden select-none"
      style={{ zIndex: 99999, background: '#b0657f', fontFamily: 'var(--font-body)' }}
    >
      <video ref={videoRef} src={asset('/assets/bg/home.mp4')} autoPlay loop muted playsInline className={`${LAYER} object-cover`} />
      <canvas ref={sceneRef} aria-hidden className={`${LAYER} pointer-events-none`} />
      <canvas
        ref={fogRef}
        aria-hidden
        className={`${LAYER} cursor-grab active:cursor-grabbing`}
        style={{ touchAction: 'none', pointerEvents: phase === 'fog' ? 'auto' : 'none' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      <canvas ref={inkRef} aria-hidden className={`${LAYER} pointer-events-none transition-opacity duration-700`} style={{ fontFamily: 'var(--font-display)', opacity: letter ? 0 : 1 }} />
      <p className="sr-only" aria-live="polite">
        {phase === 'fog' && GLASS_OPENING.join(' ')}
        {phase === 'written' && GLASS_GREETING.join(' ')}
      </p>

      {treeReady && photo === null && (
        <>
          {BAUBLES.map((bauble, i) => (
            <button
              key={bauble.image}
              aria-label={`Mở quả châu ${i + 1}`}
              className="absolute rounded-full cursor-pointer"
              style={hit(tree.x + bauble.x * tree.height, tree.y - bauble.up * tree.height, baubleHit)}
              onClick={() => {
                setPhoto(i)
                setSeen((prev) => (prev.includes(i) ? prev : [...prev, i]))
              }}
            />
          ))}
          <button
            aria-label="Chạm ngôi sao trên đỉnh cây"
            className="absolute rounded-full cursor-pointer"
            style={hit(tree.x, tree.y - tree.height)}
            onClick={() => go('written')}
          />
        </>
      )}

      <AnimatePresence>
        {hint && (
          <motion.div
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-0 bottom-10 flex justify-center"
          >
            <button className={PILL} style={{ ...PAPER, borderRadius: 99 }} onClick={() => go('clear')}>{hint}</button>
          </motion.div>
        )}

        {opened && (
          <motion.div
            key="photo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center p-4"
            style={{ background: 'rgba(255, 214, 228, 0.38)' }}
            onClick={() => setPhoto(null)}
          >
            <motion.figure
              initial={{ scale: still ? 1 : 0.7 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="p-4 text-center max-w-[440px]"
              style={PAPER}
              onClick={(e) => e.stopPropagation()}
            >
              <img src={opened.image} alt={opened.caption} draggable={false} className="mx-auto max-w-full max-h-[58dvh] rounded-[14px]" />
              <figcaption className="my-3 text-[1.65rem] leading-tight" style={{ fontFamily: 'var(--font-display)' }}>{opened.caption}</figcaption>
              <button autoFocus className={PILL} style={{ border: '1px solid #d99bb4' }} onClick={() => setPhoto(null)}>Treo lại lên cây</button>
            </motion.figure>
          </motion.div>
        )}

        {letter && (
          <motion.div
            key="letter"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            className="absolute inset-0 flex items-center justify-center p-4"
          >
            <motion.article
              ref={focusLetter}
              tabIndex={-1}
              initial={{ y: still ? 0 : 60 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[560px] max-h-[calc(100dvh-120px)] overflow-y-auto px-6 py-7 sm:px-10 sm:py-9 text-[1.05rem] leading-[1.75] select-text outline-none"
              style={{ ...PAPER, background: 'rgba(255, 245, 248, 0.97)' }}
            >
              {[...LETTER, LETTER_ENDING].map((text, i) => (
                <motion.p
                  key={text}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: still ? 0 : 1.2, delay: still ? 0 : 0.6 + i * 1.4 }}
                  className={i === LETTER.length ? 'text-center text-[1.9rem] leading-snug mt-2' : 'mb-4'}
                  style={i === LETTER.length ? { fontFamily: 'var(--font-display)', color: '#7a2752' } : undefined}
                >
                  {text}
                </motion.p>
              ))}
              <div className="mt-6 text-center">
                <button className={PILL} style={{ border: '1px solid #d99bb4' }} onClick={backToTree}>Nhìn lại cây thông</button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={onClose}
        aria-label="Đóng"
        className="absolute top-4 right-4 w-11 h-11 flex items-center justify-center rounded-full cursor-pointer"
        style={{ ...PAPER, borderRadius: '50%' }}
      >
        <X size={16} />
      </button>
    </motion.div>
  )
}

function ChristmasWindowInner() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  return (
    <>
      <CornerButton icon={TreePine} label="Noel tới trễ nè" glow onClick={() => setOpen(true)} />
      {createPortal(<AnimatePresence>{open && <ChristmasScreen onClose={close} />}</AnimatePresence>, document.body)}
    </>
  )
}

export default function ChristmasWindow() {
  if (!isOccasion('christmas')) return null
  return <ChristmasWindowInner />
}
