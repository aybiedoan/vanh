'use client'

import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Gift } from 'lucide-react'
import PomodoroTimer from './pomodoro/PomodoroTimer'
import PlaylistWidget from './PlaylistWidget'
import EnergyBubble from './EnergyBubble'
import ConfessionLetterModal from './ConfessionLetter'
import BirthdayOverlay from './BirthdayOverlay'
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

        <GiftPortalButton onOpen={onOpenShowroom} />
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

function GiftPortalButton({ onOpen }: { onOpen: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div className="relative flex items-center justify-end">
      <AnimatePresence>
        {hovered && (
          <motion.span
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.18 }}
            className="absolute right-12 whitespace-nowrap text-xs tracking-wide pointer-events-none select-none"
            style={{ fontFamily: 'var(--font-body)', color: 'hsl(332 80% 88%)' }}
          >
            Quà 1/6 nè, mở ra xem đi
          </motion.span>
        )}
      </AnimatePresence>
      <motion.button
        onClick={onOpen}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.93 }}
        className="w-10 h-10 flex items-center justify-center rounded-full cursor-pointer select-none text-lg"
        style={{
          background: 'rgba(255, 220, 235, 0.12)',
          border: '1px solid rgba(255, 200, 220, 0.28)',
          color: '#ffe3f1',
          backdropFilter: 'blur(12px)',
        }}
        animate={{
          boxShadow: [
            '0 0 16px hsl(332 80% 55% / 0.15)',
            '0 0 28px hsl(332 80% 55% / 0.35)',
            '0 0 16px hsl(332 80% 55% / 0.15)',
          ],
        }}
        transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
      >
        <motion.span
          animate={{ scale: [1, 1.25, 1], rotate: [0, -8, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
          style={{ display: 'inline-block' }}
        >
          <Gift size={18} strokeWidth={1.75} />
        </motion.span>
      </motion.button>
    </div>
  )
}
