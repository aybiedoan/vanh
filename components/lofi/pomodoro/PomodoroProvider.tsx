'use client'

import { createContext, useContext } from 'react'
import { usePomodoro } from '@/hooks/usePomodoro'

const PomodoroContext = createContext<ReturnType<typeof usePomodoro> | null>(null)

export function PomodoroProvider({ children }: { children: React.ReactNode }) {
  const pomodoro = usePomodoro()
  return <PomodoroContext.Provider value={pomodoro}>{children}</PomodoroContext.Provider>
}

export function usePomodoroContext() {
  const ctx = useContext(PomodoroContext)
  if (!ctx) throw new Error('usePomodoroContext phải nằm trong PomodoroProvider')
  return ctx
}
