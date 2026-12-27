'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'

export default function CornerButton({
  icon: Icon,
  label,
  glow = false,
  onClick,
}: {
  icon: LucideIcon
  label: string
  /** Sáng nhẹ theo nhịp quyển sách trong video nền. */
  glow?: boolean
  onClick: (e: React.MouseEvent) => void
}) {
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
            {label}
          </motion.span>
        )}
      </AnimatePresence>
      {glow && <span aria-hidden className="book-glow absolute right-0 w-10 h-10 rounded-full pointer-events-none" />}
      <motion.button
        onClick={onClick}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        aria-label={label}
        className="relative w-10 h-10 flex items-center justify-center rounded-full cursor-pointer select-none"
        style={{
          background: 'rgba(255, 220, 235, 0.12)',
          border: '1px solid rgba(255, 200, 220, 0.28)',
          color: '#ffe3f1',
          backdropFilter: 'blur(12px)',
          touchAction: 'manipulation',
        }}
      >
        <Icon size={18} strokeWidth={1.75} />
      </motion.button>
    </div>
  )
}
