export type PausablePlaylist = {
  /** Dừng nếu đang phát; trả về true nếu trước đó đang phát. */
  pause: () => boolean
  resume: () => void
}

let playlist: PausablePlaylist | null = null
let resumeOnRelease = false
const holds = new Set<symbol>()

export function registerPlaylist(p: PausablePlaylist): () => void {
  playlist = p
  return () => {
    if (playlist !== p) return
    playlist = null
    resumeOnRelease = false
  }
}

/**
 * Yêu cầu playlist nhường nhạc. Gọi hàm trả về để trả lại; playlist chỉ phát tiếp
 * khi mọi nơi đã trả và trước đó nó đang phát.
 */
export function holdPlaylist(): () => void {
  const hold = Symbol('hold')
  if (holds.size === 0) resumeOnRelease = playlist?.pause() ?? false
  holds.add(hold)
  return () => {
    if (!holds.delete(hold) || holds.size > 0) return
    if (resumeOnRelease) playlist?.resume()
    resumeOnRelease = false
  }
}

export type Track = ReturnType<typeof createTrack>

export function createTrack(url: string, { volume = 1, loop = false } = {}) {
  const el = new Audio(url)
  el.loop = loop
  el.volume = volume
  let frame = 0
  let unlocking = false

  const start = () => {
    unlocking = false
    el.play().catch((err) => console.warn(`Không phát được ${url}:`, err))
  }

  const fadeTo = (target: number, ms: number, onEnd?: () => void) => {
    cancelAnimationFrame(frame)
    const from = el.volume
    const startedAt = performance.now()
    const step = () => {
      const t = Math.min(1, (performance.now() - startedAt) / ms)
      el.volume = from + (target - from) * t
      if (t < 1) frame = requestAnimationFrame(step)
      else onEnd?.()
    }
    step()
  }

  return {
    play() {
      el.volume = volume
      start()
    },
    fadeIn(ms: number) {
      el.volume = 0
      start()
      fadeTo(volume, ms)
    },
    fadeOut(ms: number) {
      fadeTo(0, ms, () => el.pause())
    },
    stop() {
      cancelAnimationFrame(frame)
      unlocking = false
      el.pause()
      el.currentTime = 0
    },
    setMuted(muted: boolean) {
      el.muted = muted
    },
    /** iOS chỉ cho phát sau này nếu play() từng được gọi ngay trong thao tác chạm. */
    unlock() {
      unlocking = true
      el.volume = 0
      el.play().then(
        () => {
          if (!unlocking) return
          unlocking = false
          el.pause()
          el.currentTime = 0
        },
        (err) => console.warn(`Không mở khóa được ${url}:`, err)
      )
    },
  }
}
