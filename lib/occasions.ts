type Occasion = { month: number; day: number; lastDay?: number; year?: number }

const OCCASIONS = {
  greeting: { month: 6, day: 1 },
  confession: { month: 6, day: 14 },
  birthday: { month: 9, day: 26, year: 2026 },
  christmas: { month: 12, day: 27, lastDay: 31, year: 2026 },
} satisfies Record<string, Occasion>

const VN_OFFSET_MS = 7 * 60 * 60 * 1000

/** Hôm nay (theo giờ Việt Nam, không phụ thuộc múi giờ máy) có phải dịp này không. */
export function isOccasion(name: keyof typeof OCCASIONS, now: Date = new Date()): boolean {
  const { month, day, lastDay = day, year }: Occasion = OCCASIONS[name]
  const vn = new Date(now.getTime() + VN_OFFSET_MS)
  return (
    vn.getUTCMonth() + 1 === month &&
    vn.getUTCDate() >= day &&
    vn.getUTCDate() <= lastDay &&
    (year === undefined || vn.getUTCFullYear() === year)
  )
}
