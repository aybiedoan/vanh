'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, Lock, Heart, X } from 'lucide-react'
import { asset } from '@/lib/asset'
import { createTrack, holdPlaylist, type Track } from '@/lib/audio/background'
import { isOccasion } from '@/lib/occasions'
import { useTypewriter } from '@/hooks/useTypewriter'

function TypingText({ text, onComplete }: { text: string; onComplete?: () => void }) {
  const soundRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    soundRef.current = new Audio(asset('/assets/snd/typing.mp3'))
    soundRef.current.preload = 'auto'
  }, [])

  const { shown } = useTypewriter(text, {
    speed: 100,
    delay: 100,
    onChar: (char) => {
      if (!soundRef.current || char === ' ' || char === '\n') return
      const sound = soundRef.current.cloneNode() as HTMLAudioElement
      sound.volume = 0.25
      sound.play().catch((err) => console.warn('Không phát được tiếng gõ:', err))
    },
    onDone: onComplete,
  })

  return (
    <h2 
      className="text-xl md:text-2xl text-pink-100 font-bold mb-8 leading-relaxed min-h-[64px]" 
      style={{ 
        fontFamily: 'var(--font-display)', 
        textShadow: '0 2px 20px rgba(255, 182, 193, 0.4)', 
        letterSpacing: '0.02em',
        whiteSpace: 'pre-line'
      }}
    >
      {shown}
      <motion.span
        animate={{ opacity: [1, 0, 1] }}
        transition={{ repeat: Infinity, duration: 0.8 }}
        className="inline-block w-[3px] h-[22px] bg-pink-300 ml-1 translate-y-0.5"
      />
    </h2>
  )
}

function ConfessionLetterButton({ onClick }: { onClick: () => void }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ 
        scale: 1.12,
        background: 'rgba(255, 200, 220, 0.25)',
        borderColor: 'rgba(255, 180, 210, 0.6)',
      }}
      whileTap={{ scale: 0.93 }}
      className="w-10 h-10 flex items-center justify-center rounded-full cursor-pointer select-none text-lg"
      style={{
        background: 'rgba(255, 220, 235, 0.12)',
        color: '#ffe3f1',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 200, 220, 0.28)',
      }}
      animate={{
        y: [0, -6, 0],
        scale: [1, 1.03, 1],
        boxShadow: [
          '0 0 10px 1px rgba(255, 182, 193, 0.2), 0 4px 12px rgba(0,0,0,0.15)',
          '0 0 22px 4px rgba(255, 182, 193, 0.45), 0 4px 12px rgba(0,0,0,0.15)',
          '0 0 10px 1px rgba(255, 182, 193, 0.2), 0 4px 12px rgba(0,0,0,0.15)',
        ],
      }}
      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
    >
      <Mail size={18} strokeWidth={1.75} />
    </motion.button>
  )
}

function ConfessionLetterModalInner() {
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<'password' | 'letter'>('password')
  const [password, setPassword] = useState('')
  const [isError, setIsError] = useState(false)
  const [showSubText, setShowSubText] = useState(false)
  
  const songRef = useRef<Track | null>(null)
  const releasePlaylistRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    songRef.current = createTrack(asset('/assets/snd/totinh.mp3'), { volume: 0.9 })
    return () => {
      songRef.current?.stop()
      releasePlaylistRef.current?.()
    }
  }, [])

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (password === '1406') {
      setIsError(false)
      setStep('letter')
      releasePlaylistRef.current = holdPlaylist()
    } else {
      setIsError(true)
      setPassword('')
      setTimeout(() => setIsError(false), 500)
    }
  }

  const resetModal = () => {
    setIsOpen(false)
    setStep('password')
    setPassword('')
    setShowSubText(false)
    songRef.current?.stop()
    releasePlaylistRef.current?.()
  }

  return (
    <>
      <ConfessionLetterButton onClick={() => setIsOpen(true)} />

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={resetModal}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm p-8 text-center rounded-2xl border flex flex-col items-center justify-center"
              style={{
                background: 'rgba(48, 25, 40, 0.82)',
                borderColor: 'rgba(255, 182, 193, 0.35)',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5), inset 0 0 20px rgba(255, 182, 193, 0.05)',
              }}
            >
              <button 
                onClick={resetModal} 
                className="absolute top-4 right-4 text-pink-300/50 hover:text-pink-200 cursor-pointer transition-colors"
              >
                <X size={16} />
              </button>

              {step === 'password' && (
                <motion.div key="pwd-step" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
                  <div 
                    className="mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-4 border"
                    style={{
                      background: 'rgba(255, 182, 193, 0.08)',
                      borderColor: 'rgba(255, 182, 193, 0.25)',
                      color: '#ffb6c1'
                    }}
                  >
                    <Lock size={18} />
                  </div>
                  <h3 className="font-semibold text-lg text-pink-100 mb-1" style={{ fontFamily: 'var(--font-display)' }}>
                    Mã khóa bí mật
                  </h3>
                  <p className="text-xs text-pink-200/60 mb-5">Nhập mật khẩu để mở thư nhé...</p>

                  <form onSubmit={handlePasswordSubmit}>
                    <motion.input
                      type="password"
                      maxLength={4}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••"
                      className="w-full text-center py-2.5 px-4 rounded-xl text-white text-xl tracking-widest focus:outline-none transition-all"
                      style={{
                        background: 'rgba(30, 12, 22, 0.4)',
                        border: '1px solid rgba(255, 182, 193, 0.2)',
                        color: '#fff',
                      }}
                      onFocus={(e) => e.target.style.borderColor = 'rgba(255, 182, 193, 0.6)'}
                      onBlur={(e) => e.target.style.borderColor = 'rgba(255, 182, 193, 0.2)'}
                      animate={isError ? { x: [-8, 8, -8, 8, 0] } : {}}
                      transition={{ duration: 0.4 }}
                    />
                    {isError && <p className="text-xs text-red-400/90 mt-2">Hình như chưa đúng rồi... 🤫</p>}
                    
                    <button 
                      type="submit" 
                      className="mt-5 w-full py-2.5 rounded-xl text-sm font-medium shadow-md cursor-pointer transition-all"
                      style={{
                        background: 'linear-gradient(135deg, rgba(255, 182, 193, 0.6) 0%, rgba(219, 112, 147, 0.6) 100%)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        color: '#fff',
                        textShadow: '0 1px 4px rgba(0,0,0,0.15)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(255, 182, 193, 0.75) 0%, rgba(219, 112, 147, 0.75) 100%)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(255, 182, 193, 0.6) 0%, rgba(219, 112, 147, 0.6) 100%)'
                      }}
                    >
                      Mở Thư
                    </button>
                  </form>
                </motion.div>
              )}

              {step === 'letter' && (
                <motion.div
                  key="letter-step"
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 120, damping: 15 }}
                  className="flex flex-col items-center w-full"
                >
                  <motion.div 
                    animate={{ scale: [1, 1.12, 1] }} 
                    transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }} 
                    className="mb-5"
                    style={{ color: '#ffb6c1' }}
                  >
                    <Heart size={44} fill="currentColor" style={{ filter: 'drop-shadow(0 0 12px rgba(255, 182, 193, 0.6))' }} />
                  </motion.div>

                  <TypingText 
                    text={`"Anh thích em, \n làm bạn gái anh nha!"`} 
                    onComplete={() => {
                      setShowSubText(true)
                      songRef.current?.play()
                    }} 
                  />

                  <AnimatePresence>
                    {showSubText && (
                      <motion.p 
                        initial={{ opacity: 0, y: 8 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 1 }} 
                        className="text-xs md:text-sm text-pink-200/70 italic font-medium max-w-[240px] leading-relaxed mt-2"
                      >
                        Khoan hãy cho anh câu trả lời nhé ☺️
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export function ConfessionLetterModal() {
  if (!isOccasion('confession')) return null
  return <ConfessionLetterModalInner />
}

export default ConfessionLetterModal
