export type Track = { id: string; title: string; url: string }
export type LoopMode = 'all' | 'one' | 'shuffle'
export type Queue = { tracks: Track[]; index: number; loopMode: LoopMode }

export const EMPTY_QUEUE: Queue = { tracks: [], index: 0, loopMode: 'all' }

const NEXT_LOOP_MODE: Record<LoopMode, LoopMode> = { all: 'one', one: 'shuffle', shuffle: 'all' }

export const currentTrack = (q: Queue): Track | undefined => q.tracks[q.index]

function step(q: Queue, by: 1 | -1, random: () => number): Queue {
  const n = q.tracks.length
  if (n < 2) return q
  const offset = q.loopMode === 'shuffle' ? 1 + Math.floor(random() * (n - 1)) : by
  return { ...q, index: (q.index + offset + n) % n }
}

export const next = (q: Queue, random = Math.random) => step(q, 1, random)
export const previous = (q: Queue, random = Math.random) => step(q, -1, random)
export const afterTrackEnds = (q: Queue, random = Math.random) =>
  q.loopMode === 'one' ? q : next(q, random)

export const select = (q: Queue, index: number): Queue => ({ ...q, index })
export const cycleLoopMode = (q: Queue): Queue => ({ ...q, loopMode: NEXT_LOOP_MODE[q.loopMode] })
export const add = (q: Queue, track: Track): Queue => ({ ...q, tracks: [...q.tracks, track] })

export function remove(q: Queue, removed: number): Queue {
  const tracks = q.tracks.filter((_, i) => i !== removed)
  const shifted = removed < q.index ? q.index - 1 : q.index
  return { ...q, tracks, index: Math.max(0, Math.min(shifted, tracks.length - 1)) }
}
