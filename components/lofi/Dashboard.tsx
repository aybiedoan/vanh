'use client'

import { useRef } from 'react'
import { motion } from 'framer-motion'
import { Gift } from 'lucide-react'
import PomodoroTimer from './pomodoro/PomodoroTimer'
import PlaylistWidget from './PlaylistWidget'
import EnergyBubble from './EnergyBubble'
import CornerButton from './CornerButton'
import ConfessionLetterModal from './ConfessionLetter'
import BirthdayOverlay from './BirthdayOverlay'
import ChristmasWindow from './ChristmasWindow'
import { asset } from '@/lib/asset'

const VIDEO_SRC = asset('/assets/bg/home.mp4')

export default function Dashboard({ onOpenShowroom }: { onOpenShowroom: () => void }) {
  const constraintsRef = useRef<HTMLDivElement>(null)
  return (
    <div ref={constraintsRef} className="fixed inset-0 overflow-hidden">
      <video
        src={VIDEO_SRC}
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none"
      />
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, rgba(60,10,30,0.18) 0%, rgba(60,10,30,0.08) 100%)' }}
      />

      <div
        className="absolute inset-x-0 top-0 flex justify-center z-10 pointer-events-none"
        style={{ paddingTop: '4vh' }}
      >
        <motion.div
          className="pointer-events-auto"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        >
          <PomodoroTimer containerRef={constraintsRef} />
        </motion.div>
      </div>

      <div className="absolute bottom-6 inset-x-0 z-20 flex flex-col-reverse items-center gap-3 pointer-events-none sm:contents">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.9, ease: 'easeOut' }}
        className="pointer-events-auto w-full max-w-[288px] sm:absolute sm:bottom-8 sm:left-8 sm:z-20 sm:w-72 sm:max-w-none"
      >
        <PlaylistWidget containerRef={constraintsRef} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.7, duration: 0.9, ease: 'easeOut' }}
        className="pointer-events-auto self-end mr-4 flex items-end gap-3 sm:mr-0 sm:absolute sm:bottom-8 sm:right-8 sm:z-20 sm:flex-col"
      >
        <ConfessionLetterModal />

        <EnergyBubble />

        <BirthdayOverlay />

        <ChristmasWindow />

        <CornerButton icon={Gift} label="Quà 1/6 nè, mở ra xem đi" glow onClick={onOpenShowroom} />
      </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.45 }}
        transition={{ delay: 1.5, duration: 1 }}
        className="absolute top-7 right-8 z-20 text-right pointer-events-none"
      />
      
    </div>
  )
}
