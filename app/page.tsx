'use client'

import { useState } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import dynamic from 'next/dynamic'
import { PomodoroProvider } from '@/components/lofi/pomodoro/PomodoroProvider'
import { LIGHT_SIZE, LIGHT_SOLID, useLightCut } from '@/hooks/useLightCut'
import { hasSeenGreeting } from '@/lib/greeting-seen'

const loadShowroom = () => import('@/components/lofi/Showroom')
const Dashboard = dynamic(() => import('@/components/lofi/Dashboard'), { ssr: false })
const Showroom = dynamic(loadShowroom, { ssr: false })

type View = 'dashboard' | 'showroom'

export default function LofiExamCanvas() {
  const [view, setView] = useState<View>('dashboard')
  const { stageRef, coverRef, lightRef, cut } = useLightCut()

  const openShowroom = () =>
    cut({
      direction: 'in',
      quick: hasSeenGreeting(),
      prepare: loadShowroom,
      swap: () => setView('showroom'),
      isReady: () => !!stageRef.current?.querySelector('[data-scene="showroom"]'),
    })

  const backToDesk = () =>
    cut({
      direction: 'out',
      quick: true,
      swap: () => setView('dashboard'),
      isReady: () => (stageRef.current?.querySelector('video')?.readyState ?? 0) >= HTMLMediaElement.HAVE_CURRENT_DATA,
    })

  return (
    <MotionConfig reducedMotion="user">
      <PomodoroProvider>
        <div className="relative w-screen h-screen overflow-hidden" style={{ background: 'var(--dusk)' }}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, ease: 'easeInOut' }}
            className="absolute inset-0"
          >
            <div ref={stageRef} className="absolute inset-0">
              {view === 'dashboard' ? <Dashboard onOpenShowroom={openShowroom} /> : <Showroom onBack={backToDesk} />}
            </div>
          </motion.div>

          <div ref={coverRef} aria-hidden className="absolute inset-0 z-[10000] overflow-hidden" style={{ visibility: 'hidden' }}>
            <div
              ref={lightRef}
              className="absolute rounded-full"
              style={{
                width: LIGHT_SIZE,
                height: LIGHT_SIZE,
                opacity: 0,
                willChange: 'transform, opacity',
                background: `radial-gradient(closest-side, var(--book-light) ${LIGHT_SOLID * 100}%, transparent 100%)`,
              }}
            />
          </div>
        </div>
      </PomodoroProvider>
    </MotionConfig>
  )
}
