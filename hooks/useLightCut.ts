import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { animate, useReducedMotion } from 'framer-motion'
import { bookPoint, farthestCorner } from '@/lib/book-light'

/** Cạnh của lớp sáng trước khi phóng, và phần tâm sáng đặc của nó. */
export const LIGHT_SIZE = 400
export const LIGHT_SOLID = 0.55

const PACE = {
  full: { rise: 0.9, hold: 0.2, clear: 0.7 },
  quick: { rise: 0.4, hold: 0.05, clear: 0.35 },
  still: { rise: 0.1, hold: 0, clear: 0.1 },
}
const PUSH_IN = 1.35
const GATHER_SEC = 0.6
const READY_TIMEOUT_MS = 2000

const nextFrame = () => new Promise(requestAnimationFrame)
const pause = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000))

async function until(isReady: () => boolean) {
  const deadline = performance.now() + READY_TIMEOUT_MS
  while (!isReady()) {
    if (performance.now() > deadline) {
      console.warn('Cảnh mới chưa sẵn sàng, mở cảnh luôn')
      return
    }
    await nextFrame()
  }
  await nextFrame()
}

type Cut = {
  /** 'in': tiến vào quyển sách. 'out': ánh sáng gom lại về quyển sách. */
  direction: 'in' | 'out'
  quick: boolean
  prepare?: () => Promise<unknown>
  swap: () => void
  isReady: () => boolean
}

/** Cắt cảnh bằng ánh sáng: cảnh chỉ đổi khi ánh sáng đã phủ kín màn hình. */
export function useLightCut() {
  const stageRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const lightRef = useRef<HTMLDivElement>(null)
  const cuttingRef = useRef(false)
  const reduced = useReducedMotion()

  const cut = async ({ direction, quick, prepare, swap, isReady }: Cut) => {
    const stage = stageRef.current
    const cover = coverRef.current
    const light = lightRef.current
    if (!stage || !cover || !light || cuttingRef.current) return
    cuttingRef.current = true

    const pace = reduced ? PACE.still : quick ? PACE.quick : PACE.full
    const { innerWidth: w, innerHeight: h } = window
    const book = bookPoint(w, h)
    const full = (farthestCorner(w, h, book) * 2) / (LIGHT_SIZE * LIGHT_SOLID)
    const entering = direction === 'in' && !reduced
    const leaving = direction === 'out' && !reduced

    cover.style.visibility = 'visible'
    light.style.left = `${book.x - LIGHT_SIZE / 2}px`
    light.style.top = `${book.y - LIGHT_SIZE / 2}px`
    stage.style.transformOrigin = `${book.x}px ${book.y}px`

    try {
      await Promise.all([
        prepare?.(),
        animate(light, { opacity: [0, 1] }, { duration: entering ? pace.rise * 0.3 : pace.rise }),
        animate(light, { scale: entering ? [0.2, full] : [full, full] }, { duration: pace.rise, ease: [0.5, 0, 0.8, 0.5] }),
        entering && animate(stage, { scale: [1, PUSH_IN] }, { duration: pace.rise, ease: [0.5, 0, 0.9, 0.6] }),
      ])

      flushSync(swap)
      animate(stage, { scale: leaving ? 1.12 : 1 }, { duration: 0 })
      await Promise.all([until(isReady), pause(pace.hold)])

      await Promise.all([
        leaving && animate(stage, { scale: 1 }, { duration: GATHER_SEC, ease: 'easeOut' }),
        leaving && animate(light, { scale: 0.2 }, { duration: GATHER_SEC, ease: [0.2, 0.7, 0.3, 1] }),
        animate(
          light,
          { opacity: 0 },
          leaving
            ? { duration: GATHER_SEC / 2, delay: GATHER_SEC / 2, ease: 'easeOut' }
            : { duration: pace.clear, ease: 'easeOut' }
        ),
      ])
    } catch (err) {
      console.error('Không chuyển được cảnh:', err)
    } finally {
      stage.style.transform = ''
      light.style.opacity = '0'
      cover.style.visibility = 'hidden'
      cuttingRef.current = false
    }
  }

  return { stageRef, coverRef, lightRef, cut }
}
