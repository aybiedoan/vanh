'use client'

import { useEffect, useMemo, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { BEAT_SEC, heartCloud, heartbeat, type HeartPoint } from '@/lib/heart'
import { seededRandom } from '@/lib/random'
import type { Star } from '@/lib/star-layout'

const GATHER_SEC = 2.4
const BEATS = 8
const SCATTER_SEC = 1.3
const STAGGER = 0.35

/** Từ chỗ khuất sáng đến chỗ sáng nhất trên khối. */
const SHADOW = [176, 66, 124]
const MIDDLE = [255, 138, 178]
const HIGHLIGHT = [255, 246, 240]
const SHADE_STEPS = 16
const GOLD = '255 214 140'
const SPRITE_PX = 48
/** Số mảng màu mềm xếp chồng làm thân trái tim. */
const BODY_COUNT = 520

const LIGHT = { x: -0.45, y: 0.6, z: 0.66 }

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const clamp = (v: number) => Math.min(1, Math.max(0, v))

function shadeColor(t: number): string {
  const [a, b, k] = t < 0.5 ? [SHADOW, MIDDLE, t * 2] : [MIDDLE, HIGHLIGHT, t * 2 - 1]
  return a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(' ')
}

/** Một đốm sáng vẽ sẵn: lõi nhỏ, quầng mềm, thêm tia nếu là một trong các ngôi sao ảnh. */
function glowSprite(rgb: string, rays = false): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = SPRITE_PX
  const ctx = sprite.getContext('2d')
  if (!ctx) return sprite
  const half = SPRITE_PX / 2
  const glow = ctx.createRadialGradient(half, half, 0, half, half, half)
  glow.addColorStop(0, rays ? '#fffaf0' : `rgb(${rgb} / 1)`)
  glow.addColorStop(rays ? 0.12 : 0.3, `rgb(${rgb} / 0.95)`)
  glow.addColorStop(rays ? 0.3 : 0.5, `rgb(${rgb} / 0.28)`)
  glow.addColorStop(1, `rgb(${rgb} / 0)`)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX)
  if (rays) {
    for (const [x, y, w, h] of [[0, half - 0.75, SPRITE_PX, 1.5], [half - 0.75, 0, 1.5, SPRITE_PX]]) {
      const ray = ctx.createLinearGradient(x, y, w > h ? SPRITE_PX : x, h > w ? SPRITE_PX : y)
      ray.addColorStop(0, `rgb(${rgb} / 0)`)
      ray.addColorStop(0.5, `rgb(${rgb} / 1)`)
      ray.addColorStop(1, `rgb(${rgb} / 0)`)
      ctx.fillStyle = ray
      ctx.fillRect(x, y, w, h)
    }
  }
  return sprite
}

function softSprite(rgb: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = SPRITE_PX
  const ctx = sprite.getContext('2d')
  if (!ctx) return sprite
  const half = SPRITE_PX / 2
  const soft = ctx.createRadialGradient(half, half, 0, half, half, half)
  soft.addColorStop(0, `rgb(${rgb} / 0.34)`)
  soft.addColorStop(0.5, `rgb(${rgb} / 0.16)`)
  soft.addColorStop(1, `rgb(${rgb} / 0)`)
  ctx.fillStyle = soft
  ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX)
  return sprite
}

/** Các ngôi sao cùng bụi sao tụ thành khối trái tim, đập vài nhịp rồi bay về. Chạm để về sớm. */
export default function HeartOfStars({
  stars,
  width,
  height,
  onDone,
}: {
  stars: Star[]
  width: number
  height: number
  onDone: () => void
}) {
  const reduced = useReducedMotion()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const leaveEarly = useRef(false)

  const particles = useMemo(() => {
    const rand = seededRandom(77)
    const count = width * height > 500_000 ? 5200 : 3200
    const every = Math.floor(count / stars.length)
    return heartCloud(count).map((point, i) => {
      const star = i % every === 0 ? stars[i / every] : undefined
      return {
        point,
        isStar: star !== undefined,
        from: star ?? { x: rand() * width, y: rand() * height },
        delay: rand() * STAGGER,
        size: 0.55 + rand() ** 4 * 1.5,
        tone: (rand() - 0.5) * 0.22,
        twinkle: rand() * Math.PI * 2,
        bend: (rand() - 0.5) * 0.5,
      }
    })
  }, [stars, width, height])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const ratio = Math.min(window.devicePixelRatio, 2)
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.scale(ratio, ratio)

    const shades = Array.from({ length: SHADE_STEPS }, (_, i) => glowSprite(shadeColor(i / (SHADE_STEPS - 1))))
    const body = Array.from({ length: SHADE_STEPS }, (_, i) => softSprite(shadeColor((i / (SHADE_STEPS - 1)) * 0.72)))
    const flesh = heartCloud(BODY_COUNT)
    const gold = glowSprite(GOLD, true)
    const radius = Math.min(width * 0.36, (height - 134) / 2.6, 290)
    const center = { x: width / 2, y: (height + 46) / 2 + radius * 0.12 }
    const dot = Math.max(5.5, radius * 0.03)

    const draw = (seconds: number, gathered: (delay: number) => number, beat: number) => {
      const angle = reduced ? -0.35 : Math.sin(seconds * 0.75) * 0.6
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const scale = radius * (1 + beat * 0.1)
      ctx.clearRect(0, 0, width, height)

      const formed = gathered(STAGGER)
      const aura = ctx.createRadialGradient(center.x, center.y, radius * 0.2, center.x, center.y, radius * 2)
      aura.addColorStop(0, `rgb(255 170 200 / ${formed * (0.26 + beat * 0.2)})`)
      aura.addColorStop(1, 'rgb(255 170 200 / 0)')
      ctx.fillStyle = aura
      ctx.fillRect(0, 0, width, height)

      const lightOn = ({ normal }: HeartPoint, facing: number) =>
        Math.max(0, (normal.x * cos + normal.z * sin) * LIGHT.x + normal.y * LIGHT.y + facing * LIGHT.z)

      const blob = radius * 0.36
      for (const point of flesh) {
        const facing = point.normal.z * cos - point.normal.x * sin
        if (facing < 0.05) continue
        const shade = clamp(lightOn(point, facing) + beat * 0.12)
        const x = center.x + (point.x * cos + point.z * sin) * scale * 0.9
        const y = center.y - point.y * scale * 0.9
        ctx.globalAlpha = formed ** 2 * clamp(facing * 3)
        ctx.drawImage(body[Math.round(shade * (SHADE_STEPS - 1))], x - blob / 2, y - blob / 2, blob, blob)
      }

      for (const { point, isStar, from, delay, size, tone, twinkle, bend } of particles) {
        const p = gathered(delay)
        const facing = point.normal.z * cos - point.normal.x * sin
        const z = point.z * cos - point.x * sin
        const depth = 1 / (1 - z * 0.22)
        const x = center.x + (point.x * cos + point.z * sin) * scale * depth
        const y = center.y - point.y * scale * depth

        const arc = Math.sin(p * Math.PI) * bend
        const dx = x - from.x
        const dy = y - from.y
        const px = from.x + dx * p - dy * arc
        const py = from.y + dy * p + dx * arc

        const shade = clamp(0.08 + 0.78 * lightOn(point, facing) + tone + beat * 0.14)
        const visible = clamp(facing * 4 + 0.6) * (0.78 + 0.22 * Math.sin(seconds * 3 + twinkle))
        ctx.globalAlpha = isStar ? 1 - p * (1 - visible) : clamp(p * 4) * (1 - p * (1 - visible))
        if (ctx.globalAlpha < 0.02) continue
        const sprite = isStar ? gold : shades[Math.round(shade * (SHADE_STEPS - 1))]
        const d = dot * depth * (isStar ? 3.6 : size * 1.5)
        ctx.drawImage(sprite, px - d / 2, py - d / 2, d, d)
      }
      ctx.globalAlpha = 1
    }

    if (reduced) {
      draw(0, () => 1, 0)
      const id = setTimeout(onDone, BEATS * BEAT_SEC * 1000)
      return () => clearTimeout(id)
    }

    const start = performance.now()
    let leaveAt = GATHER_SEC + BEATS * BEAT_SEC
    let frame = 0
    leaveEarly.current = false
    const tick = () => {
      const t = (performance.now() - start) / 1000
      if (leaveEarly.current) leaveAt = Math.min(leaveAt, t)
      const leaving = t - leaveAt
      if (leaving >= SCATTER_SEC) {
        onDone()
        return
      }
      const span = 1 - STAGGER
      const gathered = (delay: number) => {
        const arrive = ease(clamp((t / GATHER_SEC - delay) / span))
        return leaving > 0 ? arrive * (1 - ease(clamp((leaving / SCATTER_SEC - delay) / span))) : arrive
      }
      draw(t, gathered, t > GATHER_SEC && leaving < 0 ? heartbeat(t - GATHER_SEC) : 0)
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [particles, width, height, reduced, onDone])

  return (
    <motion.button
      aria-label="Đưa các ngôi sao về chỗ cũ"
      onClick={() => { if (reduced) onDone(); else leaveEarly.current = true }}
      initial={{ opacity: reduced ? 0 : 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="absolute inset-0 cursor-pointer outline-none"
      style={{ zIndex: 40 }}
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 w-full h-full" />
    </motion.button>
  )
}
