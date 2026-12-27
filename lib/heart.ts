import { seededRandom } from './random.ts'

export type Vec3 = { x: number; y: number; z: number }
/** Điểm trên khối trái tim (x sang phải, y lên trên, z về phía người xem) và hướng bề mặt tại đó. */
export type HeartPoint = Vec3 & { normal: Vec3 }

/** Âm ở trong, dương ở ngoài khối trái tim (mặt cong Taubin). */
function field({ x, y, z }: Vec3): number {
  const a = x * x + 2.25 * z * z + y * y - 1
  return a * a * a - x * x * y * y * y - 0.1125 * z * z * y * y * y
}

function normalAt(p: Vec3): Vec3 {
  const e = 0.001
  const n = {
    x: field({ ...p, x: p.x + e }) - field({ ...p, x: p.x - e }),
    y: field({ ...p, y: p.y + e }) - field({ ...p, y: p.y - e }),
    z: field({ ...p, z: p.z + e }) - field({ ...p, z: p.z - e }),
  }
  const length = Math.hypot(n.x, n.y, n.z) || 1
  return { x: n.x / length, y: n.y / length, z: n.z / length }
}

function surfaceToward(dir: Vec3): Vec3 {
  let inside = 0
  let outside = 2
  for (let k = 0; k < 20; k++) {
    const mid = (inside + outside) / 2
    if (field({ x: dir.x * mid, y: dir.y * mid, z: dir.z * mid }) < 0) inside = mid
    else outside = mid
  }
  return { x: dir.x * inside, y: dir.y * inside, z: dir.z * inside }
}

/** Mặt cong nghiêng nhiều thì ít tia trúng hơn; giữ điểm theo diện tích để hạt rải đều. */
const MAX_AREA = 2.6

/** Rải ngẫu nhiên `count` điểm đều theo diện tích trên bề mặt khối trái tim. */
export function heartCloud(count: number): HeartPoint[] {
  const rand = seededRandom(14)
  const cloud: HeartPoint[] = []
  // Dãy R2 phủ đều hơn số ngẫu nhiên thuần nên không để lại mảng trống.
  for (let i = 1; cloud.length < count; i++) {
    const y = ((i * 0.7548776662) % 1) * 2 - 1
    const turn = ((i * 0.5698402910) % 1) * Math.PI * 2
    const ring = Math.sqrt(1 - y * y)
    const dir = { x: Math.cos(turn) * ring, y, z: Math.sin(turn) * ring }
    const p = surfaceToward(dir)
    const normal = normalAt(p)
    const tilt = Math.max(0.05, normal.x * dir.x + normal.y * dir.y + normal.z * dir.z)
    const area = (p.x * p.x + p.y * p.y + p.z * p.z) / tilt
    if (rand() * MAX_AREA < area) cloud.push({ ...p, normal })
  }
  return cloud
}

export const BEAT_SEC = 1.15

/** Độ phồng 0..1 của nhịp tim: một nhịp mạnh, một nhịp nhẹ ngay sau, rồi nghỉ. */
export function heartbeat(seconds: number): number {
  const t = seconds % BEAT_SEC
  const thump = (at: number, width: number) => Math.exp(-(((t - at) / width) ** 2))
  return thump(0.16, 0.075) + 0.55 * thump(0.42, 0.085)
}
