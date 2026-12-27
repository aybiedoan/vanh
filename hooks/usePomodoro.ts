'use client'

import { useEffect, useMemo, useReducer } from 'react'
import type { PomodoroMode, PomodoroSettings } from '@/lib/pomodoro/types'
import { MODE_META } from '@/lib/pomodoro/constants'
import { INITIAL_CYCLE, cycleReducer, planRemaining } from '@/lib/pomodoro/cycle'
import { loadState, saveState } from '@/lib/pomodoro/storage'
import { playBell } from '@/lib/pomodoro/audio'

const TICK_MS = 250

function notifyFinished(mode: PomodoroMode) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  if (document.visibilityState === 'visible') return
  const body = mode === 'pomodoro' ? 'Tới giờ nghỉ rồi đó!' : 'Sẵn sàng tập trung lại nha!'
  try {
    new Notification('Hết giờ!', { body, icon: '/favicon.ico' })
  } catch (err) {
    console.warn('Không gửi được thông báo hết giờ:', err)
  }
}

export function usePomodoro() {
  const [state, dispatch] = useReducer(cycleReducer, INITIAL_CYCLE)
  const {
    hydrated, settings, tasks, activeTaskId, pomodoroCount,
    mode, status, secondsLeft, completions, lastCompleted,
  } = state

  useEffect(() => {
    dispatch({ type: 'hydrate', saved: loadState() })
  }, [])

  useEffect(() => {
    if (!hydrated) return
    saveState({ settings, tasks, activeTaskId, pomodoroCount, mode })
  }, [hydrated, settings, tasks, activeTaskId, pomodoroCount, mode])

  useEffect(() => {
    if (status !== 'running') return
    const tick = () => dispatch({ type: 'tick', now: Date.now() })
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }
    const id = setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [status])

  useEffect(() => {
    if (completions === 0 || lastCompleted === null) return
    if (settings.soundEnabled) playBell(settings.volume)
    notifyFinished(lastCompleted)
  }, [completions])

  useEffect(() => {
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
    const ss = String(secondsLeft % 60).padStart(2, '0')
    document.title = `[${mm}:${ss}] ${MODE_META[mode].label} · Vanh thi tốt nhaaa!`
  }, [secondsLeft, mode])

  useEffect(() => {
    const { hue, sat, light } = MODE_META[mode]
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="hsl(${hue} ${sat}% ${light}%)"/></svg>`
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']")
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.href = 'data:image/svg+xml,' + encodeURIComponent(svg)
  }, [mode])

  const stats = useMemo(
    () => planRemaining({ tasks, settings, pomodoroCount }, Date.now()),
    [tasks, settings, pomodoroCount]
  )

  const actions = useMemo(
    () => ({
      startOrPause: () => {
        if (status !== 'running' && typeof Notification !== 'undefined' && Notification.permission === 'default') {
          Notification.requestPermission().catch((err) =>
            console.warn('Không xin được quyền thông báo:', err)
          )
        }
        dispatch({ type: 'startOrPause', now: Date.now() })
      },
      reset: () => dispatch({ type: 'reset' }),
      skip: () => dispatch({ type: 'skip' }),
      setMode: (m: PomodoroMode) => dispatch({ type: 'setMode', mode: m }),
      updateSettings: (patch: Partial<PomodoroSettings>) => dispatch({ type: 'updateSettings', patch }),
      addTask: (title: string, estPomodoros: number) =>
        dispatch({
          type: 'addTask',
          id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          title,
          estPomodoros,
        }),
      toggleTaskDone: (id: string) => dispatch({ type: 'toggleTaskDone', id }),
      removeTask: (id: string) => dispatch({ type: 'removeTask', id }),
      setActiveTask: (id: string | null) => dispatch({ type: 'setActiveTask', id }),
      updateTaskEstimate: (id: string, delta: number) => dispatch({ type: 'updateTaskEstimate', id, delta }),
    }),
    [status]
  )

  return { mode, status, secondsLeft, pomodoroCount, settings, tasks, activeTaskId, stats, ...actions }
}
