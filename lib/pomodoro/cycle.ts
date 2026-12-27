import type { PersistedState, PomodoroMode, PomodoroSettings, Task, TimerStatus } from './types'
import { DEFAULT_SETTINGS, modeDurationSec } from './constants.ts'

export type CycleState = PersistedState & {
  hydrated: boolean
  status: TimerStatus
  secondsLeft: number
  endsAt: number | null
  /** Tăng 1 mỗi khi một phiên chạy hết giờ (không tính bỏ qua). */
  completions: number
  lastCompleted: PomodoroMode | null
}

export type CycleEvent =
  | { type: 'hydrate'; saved: PersistedState }
  | { type: 'tick'; now: number }
  | { type: 'startOrPause'; now: number }
  | { type: 'reset' }
  | { type: 'skip' }
  | { type: 'setMode'; mode: PomodoroMode }
  | { type: 'updateSettings'; patch: Partial<PomodoroSettings> }
  | { type: 'addTask'; id: string; title: string; estPomodoros: number }
  | { type: 'toggleTaskDone'; id: string }
  | { type: 'removeTask'; id: string }
  | { type: 'setActiveTask'; id: string | null }
  | { type: 'updateTaskEstimate'; id: string; delta: number }

export const INITIAL_CYCLE: CycleState = {
  settings: DEFAULT_SETTINGS,
  tasks: [],
  activeTaskId: null,
  pomodoroCount: 0,
  mode: 'pomodoro',
  hydrated: false,
  status: 'idle',
  secondsLeft: modeDurationSec('pomodoro', DEFAULT_SETTINGS),
  endsAt: null,
  completions: 0,
  lastCompleted: null,
}

const clampEstimate = (n: number) => Math.max(1, Math.min(99, n))

const secondsUntil = (endsAt: number, now: number) =>
  Math.max(0, Math.ceil((endsAt - now) / 1000))

const idleIn = (s: CycleState, mode: PomodoroMode): CycleState => ({
  ...s,
  mode,
  status: 'idle',
  endsAt: null,
  secondsLeft: modeDurationSec(mode, s.settings),
})

const isLongBreakDue = (count: number, s: PomodoroSettings) =>
  count > 0 && count % s.longBreakInterval === 0

function modeAfter(s: CycleState): PomodoroMode {
  if (s.mode !== 'pomodoro') return 'pomodoro'
  return isLongBreakDue(s.pomodoroCount, s.settings) ? 'long_break' : 'short_break'
}

function complete(s: CycleState, now: number): CycleState {
  const finished = s.mode === 'pomodoro'
    ? {
        ...s,
        pomodoroCount: s.pomodoroCount + 1,
        tasks: patchTask(s.tasks, s.activeTaskId, (t) => ({ actPomodoros: t.actPomodoros + 1 })),
      }
    : s
  const next = {
    ...idleIn(finished, modeAfter(finished)),
    completions: s.completions + 1,
    lastCompleted: s.mode,
  }
  const autoStart = next.mode === 'pomodoro'
    ? s.settings.autoStartPomodoros
    : s.settings.autoStartBreaks
  return autoStart ? { ...next, status: 'running', endsAt: now + next.secondsLeft * 1000 } : next
}

const patchTask = (tasks: Task[], id: string | null, patch: (t: Task) => Partial<Task>) =>
  tasks.map((t) => (t.id === id ? { ...t, ...patch(t) } : t))

export function cycleReducer(s: CycleState, e: CycleEvent): CycleState {
  switch (e.type) {
    case 'hydrate':
      return { ...idleIn({ ...s, ...e.saved }, e.saved.mode), hydrated: true }

    case 'tick': {
      if (s.status !== 'running' || s.endsAt === null) return s
      const secondsLeft = secondsUntil(s.endsAt, e.now)
      if (secondsLeft === 0) return complete(s, e.now)
      return secondsLeft === s.secondsLeft ? s : { ...s, secondsLeft }
    }

    case 'startOrPause': {
      if (s.status === 'running' && s.endsAt !== null) {
        return { ...s, status: 'paused', secondsLeft: secondsUntil(s.endsAt, e.now), endsAt: null }
      }
      const secondsLeft = s.status === 'paused' ? s.secondsLeft : modeDurationSec(s.mode, s.settings)
      return { ...s, status: 'running', secondsLeft, endsAt: e.now + secondsLeft * 1000 }
    }

    case 'reset':
      return idleIn(s, s.mode)

    case 'skip':
      return idleIn(s, modeAfter(s))

    case 'setMode':
      return idleIn(s, e.mode)

    case 'updateSettings': {
      const next = { ...s, settings: { ...s.settings, ...e.patch } }
      return s.status === 'idle' ? idleIn(next, s.mode) : next
    }

    case 'addTask': {
      const title = e.title.trim()
      if (!title) return s
      const task: Task = {
        id: e.id,
        title,
        estPomodoros: clampEstimate(Math.round(e.estPomodoros) || 1),
        actPomodoros: 0,
        isCompleted: false,
      }
      return { ...s, tasks: [...s.tasks, task] }
    }

    case 'toggleTaskDone':
      return { ...s, tasks: patchTask(s.tasks, e.id, (t) => ({ isCompleted: !t.isCompleted })) }

    case 'removeTask':
      return {
        ...s,
        tasks: s.tasks.filter((t) => t.id !== e.id),
        activeTaskId: s.activeTaskId === e.id ? null : s.activeTaskId,
      }

    case 'setActiveTask':
      return { ...s, activeTaskId: s.activeTaskId === e.id ? null : e.id }

    case 'updateTaskEstimate':
      return {
        ...s,
        tasks: patchTask(s.tasks, e.id, (t) => ({ estPomodoros: clampEstimate(t.estPomodoros + e.delta) })),
      }
  }
}

export type PomodoroStats = { totalRemaining: number; finishAt: Date | null }

export function planRemaining(
  { tasks, settings, pomodoroCount }: Pick<CycleState, 'tasks' | 'settings' | 'pomodoroCount'>,
  now: number
): PomodoroStats {
  const totalRemaining = tasks.reduce(
    (sum, t) => (t.isCompleted ? sum : sum + Math.max(0, t.estPomodoros - t.actPomodoros)),
    0
  )
  if (totalRemaining === 0) return { totalRemaining, finishAt: null }

  let minutes = totalRemaining * settings.pomodoro
  for (let i = 1; i < totalRemaining; i++) {
    minutes += isLongBreakDue(pomodoroCount + i, settings) ? settings.longBreak : settings.shortBreak
  }
  return { totalRemaining, finishAt: new Date(now + minutes * 60_000) }
}
