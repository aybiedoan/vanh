import { bookPoint } from './book-light.ts'
import { BAUBLES, GLASS_GREETING, GLASS_OPENING, baubleRadius, treeBox, treeLights, type TreeBox, type TreeLight } from './christmas.ts'
import { seededRandom } from './random.ts'

/** Kính mờ, kính trong thấy cây thông, kính mờ lại có chữ. */
export type GlassPhase = 'fog' | 'clear' | 'written'

const VIDEO = { width: 1280, height: 720 }
/** Lớp sương vẽ ở nửa độ phân giải: nó vốn nhoè nên không cần nét. */
const FOG_SCALE = 0.5
const FOG_IN = { delay: 600, duration: 2400 }
const FOG_OUT_MS = 1900
const FOG_BACK_MS = 1700
const OPENING_DELAY_MS = 2200
const LINE_MS = 1100
const HEAD_FADE_MS = 900
/** Chia kính thành lưới GRID×GRID ô, lau chừng này phần kính thì sương còn lại tự tan. */
const GRID = 12
const WIPED_ENOUGH = 0.55
/** Cây chỉ bắt đầu ghép khi kính đã lau xong. */
const TREE_DELAY_MS = 500
const TREE_GROW_MS = 3200
/** Khung hình chậm hơn mức này thì vẽ bớt hạt. */
const SLOW_FRAME_MS = 26

/** Thời gian từ lúc lau xong tới khi cây ghép xong. */
export const TREE_MS = TREE_DELAY_MS + TREE_GROW_MS

/** Thời gian từ lúc kính bắt đầu mờ lại tới khi viết xong lời chào. */
export const GREETING_MS = FOG_BACK_MS + GLASS_GREETING.length * LINE_MS

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const smooth = (t: number) => t * t * (3 - 2 * t)

type Point = { x: number; y: number }
type Layer = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ canvas 2D')
  return ctx
}

function layer(width: number, height: number): Layer {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return { canvas, ctx: context(canvas) }
}

function radial(size: number, stops: [number, string][]): HTMLCanvasElement {
  const { canvas, ctx } = layer(size, size)
  const half = size / 2
  const fill = ctx.createRadialGradient(half, half, 0, half, half, half)
  for (const [at, color] of stops) fill.addColorStop(at, color)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, size, size)
  return canvas
}

const glow = (rgb: string) =>
  radial(64, [[0, `rgb(${rgb})`], [0.18, `rgb(${rgb} / 0.9)`], [0.42, `rgb(${rgb} / 0.22)`], [1, `rgb(${rgb} / 0)`]])

function starSprite(): HTMLCanvasElement {
  const sprite = glow('255 236 190')
  const ctx = context(sprite)
  for (const [x, y, w, h] of [[0, 31, 64, 2], [31, 0, 2, 64]]) {
    const ray = ctx.createLinearGradient(x, y, w > h ? 64 : x, h > w ? 64 : y)
    ray.addColorStop(0, 'rgb(255 236 190 / 0)')
    ray.addColorStop(0.5, '#fff')
    ray.addColorStop(1, 'rgb(255 236 190 / 0)')
    ctx.fillStyle = ray
    ctx.fillRect(x, y, w, h)
  }
  return sprite
}

type Options = {
  video: HTMLVideoElement
  scene: HTMLCanvasElement
  fog: HTMLCanvasElement
  ink: HTMLCanvasElement
  /** Bỏ mọi chuyển động, đổi trạng thái ngay. */
  still: boolean
  onCleared: () => void
}

/** Vẽ toàn bộ cảnh ô cửa sổ. Bên ngoài chỉ báo tay lau ở đâu và kính đang ở trạng thái nào. */
export function createChristmasScene({ video, scene, fog, ink, still, onCleared }: Options) {
  const sceneCtx = context(scene)
  const fogCtx = context(fog)
  const inkCtx = context(ink)
  const font = getComputedStyle(ink).fontFamily
  const rand = seededRandom(77)
  const lights = treeLights(2300)
  const sprites: Record<TreeLight['tint'], HTMLCanvasElement> = {
    white: glow('255 250 246'),
    cream: glow('255 218 176'),
    pink: glow('255 176 205'),
    rose: glow('236 120 168'),
  }
  const star = starSprite()
  const finger = radial(128, [[0, 'rgb(0 0 0 / 0.8)'], [0.5, 'rgb(0 0 0 / 0.55)'], [0.75, 'rgb(0 0 0 / 0.16)'], [1, 'rgb(0 0 0 / 0)']])

  let width = 0
  let height = 0
  let tree: TreeBox = { x: 0, y: 0, height: 0 }
  let book: Point = { x: 0, y: 0 }
  let wiped = layer(1, 1)
  let small = layer(1, 1)
  let tiny = layer(1, 1)
  let mist = layer(1, 1)
  let flakes: { x: number; y: number; near: number; sway: number }[] = []

  let phase: GlassPhase = 'fog'
  let phaseAt = performance.now()
  const startedAt = phaseAt
  let touchedAt: number | null = null
  let finger0: Point | null = null
  let drips: { x: number; y: number; speed: number; left: number; r: number }[] = []
  const cells = new Set<number>()
  let clearedAt: number | null = null
  let shown = 0
  let seen = 0
  let every = 1
  let average = 16
  let previous = phaseAt
  let frameId = 0

  const resize = () => {
    width = window.innerWidth
    height = window.innerHeight
    const ratio = Math.min(window.devicePixelRatio, 2)
    for (const ctx of [sceneCtx, inkCtx]) {
      ctx.canvas.width = width * ratio
      ctx.canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    fog.width = width * FOG_SCALE
    fog.height = height * FOG_SCALE
    const before = wiped.canvas
    wiped = layer(fog.width, fog.height)
    wiped.ctx.drawImage(before, 0, 0, wiped.canvas.width, wiped.canvas.height)
    small = layer(width / 9, height / 9)
    tiny = layer(width / 26, height / 26)
    mist = layer(fog.width, fog.height)
    for (let i = 0; i < (width * height) / 900; i++) {
      mist.ctx.fillStyle = `rgb(255 255 255 / ${0.06 + rand() * 0.2})`
      mist.ctx.beginPath()
      mist.ctx.arc(rand() * fog.width, rand() * fog.height, 0.4 + rand() ** 4 * 2.2, 0, Math.PI * 2)
      mist.ctx.fill()
    }
    tree = treeBox(width, height)
    book = bookPoint(width, height)
    flakes = Array.from({ length: Math.min(190, Math.round((width * height) / 4200)) }, () => ({
      x: rand() * width,
      y: rand() * height,
      near: 0.35 + rand() * 0.65,
      sway: rand() * Math.PI * 2,
    }))
  }

  const setPhase = (next: GlassPhase) => {
    phase = next
    phaseAt = performance.now()
    if (next === 'clear') clearedAt ??= phaseAt
  }

  const wipeTo = (x: number, y: number) => {
    if (phase !== 'fog') return
    touchedAt ??= performance.now()
    const r = clamp(Math.min(width, height) * 0.075, 34, 62)
    const from = finger0 ?? { x, y }
    const distance = Math.hypot(x - from.x, y - from.y)
    const stamps = Math.ceil(distance / (r * 0.22)) || 1
    const half = r * 1.5 * FOG_SCALE
    for (let i = 1; i <= stamps; i++) {
      const cx = from.x + ((x - from.x) * i) / stamps
      const cy = from.y + ((y - from.y) * i) / stamps
      wiped.ctx.drawImage(finger, cx * FOG_SCALE - half, cy * FOG_SCALE - half, half * 2, half * 2)
      for (const dx of [-0.6, 0, 0.6]) {
        for (const dy of [-0.6, 0, 0.6]) {
          const column = Math.floor(((cx + dx * r) / width) * GRID)
          const row = Math.floor(((cy + dy * r) / height) * GRID)
          if (column >= 0 && column < GRID && row >= 0 && row < GRID) cells.add(column * GRID + row)
        }
      }
    }
    finger0 = { x, y }
    if (cells.size >= GRID * GRID * WIPED_ENOUGH) {
      setPhase('clear')
      onCleared()
    }
  }

  /** Nhấc tay: vài giọt nước đọng chảy xuống từ chỗ vừa lau. */
  const lift = () => {
    if (finger0 && !still) {
      for (let i = 0; i < 2; i++) {
        drips.push({ x: finger0.x + (rand() - 0.5) * 50, y: finger0.y + 24, speed: 0.4 + rand() * 0.8, left: 70 + rand() * 110, r: 1.6 + rand() * 1.8 })
      }
    }
    finger0 = null
  }

  const write = (lines: string[], elapsed: number, alpha: number, at: number) => {
    let size = Math.min(width * 0.085, 62)
    inkCtx.font = `${size}px ${font}`
    const widest = Math.max(...lines.map((line) => inkCtx.measureText(line).width))
    size *= Math.min(1, (width * 0.84) / widest)
    inkCtx.font = `${size}px ${font}`
    inkCtx.textBaseline = 'middle'
    inkCtx.lineJoin = 'round'
    inkCtx.globalAlpha = alpha
    const lineHeight = size * 1.5
    lines.forEach((line, i) => {
      const done = still ? 1 : clamp(elapsed / LINE_MS - i)
      if (done === 0) return
      const w = inkCtx.measureText(line).width
      const x = (width - w) / 2
      const y = height * at + (i - (lines.length - 1) / 2) * lineHeight
      inkCtx.save()
      inkCtx.beginPath()
      inkCtx.rect(x - 20, y - lineHeight, (w + 40) * done, lineHeight * 2)
      inkCtx.clip()
      inkCtx.strokeStyle = 'rgb(255 240 246 / 0.6)'
      inkCtx.lineWidth = size * 0.09
      inkCtx.strokeText(line, x, y)
      inkCtx.strokeStyle = inkCtx.fillStyle = '#7a2752'
      inkCtx.lineWidth = size * 0.022
      inkCtx.strokeText(line, x, y)
      inkCtx.fillText(line, x, y)
      inkCtx.restore()
    })
    inkCtx.globalAlpha = 1
  }

  const drawTree = (seconds: number) => {
    const top = tree.y - tree.height
    const lit = smooth(clamp(shown))
    const aura = sceneCtx.createRadialGradient(tree.x, tree.y - tree.height * 0.4, 0, tree.x, tree.y - tree.height * 0.4, tree.height * 0.75)
    aura.addColorStop(0, `rgb(255 206 214 / ${lit * 0.34})`)
    aura.addColorStop(1, 'rgb(255 206 214 / 0)')
    sceneCtx.fillStyle = aura
    sceneCtx.fillRect(0, 0, width, height)

    const turn = still ? 0.35 : seconds * 0.22
    lights.forEach((light, i) => {
      if (!light.garland && i % every !== 0) return
      const p = ease(clamp((shown * 1.5 - light.delay) / 0.7))
      if (p === 0) return
      const angle = light.angle + turn
      const depth = Math.sin(angle)
      const dx = tree.x + Math.cos(angle) * light.radius * tree.height * 0.84 - book.x
      const dy = tree.y - light.up * tree.height + depth * light.radius * tree.height * 0.09 - book.y
      const arc = Math.sin(p * Math.PI) * light.bend
      const front = 0.5 + depth * 0.5
      const half = tree.height * 0.0115 * light.size * (0.75 + front * 0.45)
      sceneCtx.globalAlpha = clamp(p * 3) * (0.28 + 0.72 * front) * (still ? 0.9 : 0.76 + 0.24 * Math.sin(seconds * 2.2 + light.twinkle))
      sceneCtx.drawImage(sprites[light.tint], book.x + dx * p - dy * arc - half, book.y + dy * p + dx * arc - half, half * 2, half * 2)
    })

    const risen = smooth(clamp((shown - 0.75) * 4))
    sceneCtx.globalAlpha = risen
    const halfStar = tree.height * (seen === BAUBLES.length ? 0.15 : 0.1) * (still ? 1 : 1 + 0.12 * Math.sin(seconds * 3))
    sceneCtx.drawImage(star, tree.x - halfStar, top - halfStar, halfStar * 2, halfStar * 2)
    for (const { x: offset, up } of BAUBLES) {
      const r = baubleRadius(tree)
      const thread = r * 3
      sceneCtx.save()
      sceneCtx.translate(tree.x + offset * tree.height, tree.y - up * tree.height - thread)
      sceneCtx.rotate(still ? 0 : 0.18 * Math.sin(seconds * 1.8 + offset * 9))
      sceneCtx.strokeStyle = 'rgb(255 226 168 / 0.8)'
      sceneCtx.beginPath()
      sceneCtx.lineTo(0, 0)
      sceneCtx.lineTo(0, thread - r)
      sceneCtx.stroke()
      const halo = r * (2.5 + (still ? 0 : 0.4 * Math.sin(seconds * 2.6 + offset * 9)))
      sceneCtx.drawImage(sprites.cream, -halo, thread - halo, halo * 2, halo * 2)
      const ball = sceneCtx.createRadialGradient(-r * 0.35, thread - r * 0.4, r * 0.1, 0, thread, r)
      ball.addColorStop(0, '#ffd2cf')
      ball.addColorStop(0.28, '#f0444f')
      ball.addColorStop(1, '#a80f2b')
      sceneCtx.fillStyle = ball
      sceneCtx.beginPath()
      sceneCtx.arc(0, thread, r, 0, Math.PI * 2)
      sceneCtx.fill()
      sceneCtx.fillStyle = '#ffe2a8'
      sceneCtx.fillRect(-r * 0.2, thread - r * 1.22, r * 0.4, r * 0.28)
      sceneCtx.restore()
    }
    sceneCtx.globalAlpha = 1
  }

  const drawSnow = (seconds: number, pace: number) => {
    for (const flake of flakes) {
      if (!still) {
        flake.y += flake.near * 0.75 * pace
        flake.x += Math.sin(seconds * 0.7 + flake.sway) * 0.3 * pace
        if (flake.y > height + 6) {
          flake.y = -6
          flake.x = rand() * width
        }
      }
      const r = 1.5 + flake.near ** 2 * 8.5
      sceneCtx.globalAlpha = (still ? 1 : clamp(seconds / 3)) * flake.near * 0.85
      sceneCtx.drawImage(sprites.white, flake.x - r, flake.y - r, r * 2, r * 2)
    }
    sceneCtx.globalAlpha = 1
  }

  const fogAmount = (now: number) => {
    if (still) return phase === 'clear' ? 0 : 0.96
    if (phase === 'fog') return smooth(clamp((now - startedAt - FOG_IN.delay) / FOG_IN.duration))
    if (phase === 'clear') return 1 - smooth(clamp((now - phaseAt) / FOG_OUT_MS))
    return 0.96 * smooth(clamp((now - phaseAt) / FOG_BACK_MS))
  }

  /** Sương là chính cảnh phía sau thu nhỏ rồi phóng to, nên nhoè mà không cần bộ lọc blur nặng. */
  const drawFog = (amount: number, pace: number) => {
    fogCtx.globalCompositeOperation = 'source-over'
    fogCtx.clearRect(0, 0, fog.width, fog.height)
    if (amount < 0.01) return
    const { canvas, ctx } = small
    const scale = Math.max(canvas.width / VIDEO.width, canvas.height / VIDEO.height)
    const w = VIDEO.width * scale
    const h = VIDEO.height * scale
    ctx.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(scene, 0, 0, canvas.width, canvas.height)
    ctx.globalCompositeOperation = 'source-over'
    tiny.ctx.drawImage(canvas, 0, 0, tiny.canvas.width, tiny.canvas.height)

    fogCtx.globalAlpha = amount
    fogCtx.drawImage(tiny.canvas, 0, 0, fog.width, fog.height)
    fogCtx.fillStyle = 'rgb(255 222 233 / 0.5)'
    fogCtx.fillRect(0, 0, fog.width, fog.height)
    fogCtx.drawImage(mist.canvas, 0, 0)
    fogCtx.globalAlpha = 1
    if (phase === 'written') return

    for (const drip of drips) {
      wiped.ctx.beginPath()
      wiped.ctx.arc(drip.x * FOG_SCALE, drip.y * FOG_SCALE, drip.r, 0, Math.PI * 2)
      wiped.ctx.fill()
      drip.y += drip.speed * pace
      drip.left -= drip.speed * pace
    }
    drips = drips.filter((drip) => drip.left > 0)
    fogCtx.globalCompositeOperation = 'destination-out'
    fogCtx.drawImage(wiped.canvas, 0, 0)
  }

  const drawInk = (now: number) => {
    inkCtx.clearRect(0, 0, width, height)
    if (phase === 'written') {
      write(GLASS_GREETING, now - phaseAt - FOG_BACK_MS, 1, 0.4)
    } else if (phase === 'fog') {
      const fade = touchedAt === null ? 1 : clamp(1 - (now - touchedAt) / HEAD_FADE_MS)
      if (fade > 0) write(GLASS_OPENING, now - startedAt - OPENING_DELAY_MS, fade, width < height * 0.9 ? 0.66 : 0.4)
    }
  }

  const tick = () => {
    const now = performance.now()
    const delta = Math.min(now - previous, 100)
    previous = now
    average += (delta - average) * 0.05
    if (average > SLOW_FRAME_MS && every < 3) {
      every++
      average = 16
    }
    const pace = delta / 16.67
    const seconds = (now - startedAt) / 1000
    if (clearedAt !== null) shown = still ? 1 : clamp((now - clearedAt - TREE_DELAY_MS) / TREE_GROW_MS)
    sceneCtx.clearRect(0, 0, width, height)
    drawTree(seconds)
    drawSnow(seconds, pace)
    drawFog(fogAmount(now), pace)
    drawInk(now)
    frameId = requestAnimationFrame(tick)
  }

  resize()
  window.addEventListener('resize', resize)
  document.fonts
    .load(`40px ${font}`, [...GLASS_OPENING, ...GLASS_GREETING].join(''))
    .catch((err) => console.warn('Không tải được phông chữ viết tay:', err))
  frameId = requestAnimationFrame(tick)

  return {
    wipeTo,
    lift,
    setPhase,
    setSeen: (count: number) => { seen = count },
    destroy: () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resize)
    },
  }
}

export type ChristmasScene = ReturnType<typeof createChristmasScene>
