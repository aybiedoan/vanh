import { seededRandom } from './random.ts'

export type Point = { x: number; y: number }
export type Star = Point & {
  /** Độ sáng 0..1. */
  magnitude: number
  /** Một trong số ít sao sáng nhất, có tia. */
  bright: boolean
  /** 0..1, dùng để chọn sắc ánh sáng. */
  tint: number
}

/** Cạnh vùng chạm của một ngôi sao; hai tâm sao luôn cách nhau ít nhất chừng này. */
export const STAR_HIT = 44

/** Chỗ mong muốn theo chiều ngang (0..1) của từng sao sáng, từ trên xuống dưới. */
const BRIGHT_AT = [0.3, 0.8, 0.12, 0.6, 0.9, 0.4]

const MARGIN = { x: 32, top: 90, bottom: 36 }

/** Chia trời thành ô rồi xê dịch sao trong ô: rải đều mọi cỡ màn mà vẫn tự nhiên. */
export function layoutStars(count: number, width: number, height: number): Star[] {
  const rand = seededRandom(99)
  const w = width - MARGIN.x * 2
  const h = height - MARGIN.top - MARGIN.bottom
  const cols = Math.min(Math.max(1, Math.round(Math.sqrt((count * w) / h))), Math.floor(w / STAR_HIT))
  const rows = Math.ceil(count / cols)
  const cellH = h / rows

  const stars: Star[] = []
  for (let row = 0; row < rows; row++) {
    const inRow = Math.floor((count * (row + 1)) / rows) - Math.floor((count * row) / rows)
    const cellW = w / inRow
    const jitter = (cell: number) => (rand() - 0.5) * Math.max(0, cell - STAR_HIT)
    const stagger = Math.min(cellW * 0.15, 26) * (row % 2 ? 1 : -1)
    for (let col = 0; col < inRow; col++) {
      stars.push({
        x: MARGIN.x + (col + 0.5) * cellW + jitter(cellW) + stagger,
        y: MARGIN.top + (row + 0.5) * cellH + jitter(cellH),
        magnitude: rand() * 0.45,
        bright: false,
        tint: rand(),
      })
    }
  }

  const span = count / BRIGHT_AT.length
  BRIGHT_AT.forEach((at, k) => {
    const band = stars.slice(Math.floor(k * span), Math.floor((k + 1) * span))
    const star = band.reduce((a, b) => (Math.abs(b.x - at * width) < Math.abs(a.x - at * width) ? b : a))
    star.bright = true
    star.magnitude = 0.6 + rand() * 0.4
  })
  return stars
}

/** Chỉ số các ngôi sao gần `from` nhất, gần trước xa sau. */
export function nearestStars(stars: Star[], from: Point, count: number): number[] {
  return stars
    .map((s, i) => ({ i, d: Math.hypot(s.x - from.x, s.y - from.y) }))
    .filter(({ d }) => d > 0)
    .sort((a, b) => a.d - b.d)
    .slice(0, count)
    .map(({ i }) => i)
}
