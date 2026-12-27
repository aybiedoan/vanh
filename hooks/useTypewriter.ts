import { useEffect, useRef, useState } from 'react'
import { startTyping } from '@/lib/typing'

type Options = {
  speed: number
  delay?: number
  onChar?: (char: string) => void
  onDone?: () => void
}

/** Chỉ gõ lại từ đầu khi `text` đổi; đổi callback giữa chừng không ảnh hưởng. */
export function useTypewriter(text: string, { speed, delay = 0, onChar, onDone }: Options) {
  const [count, setCount] = useState(0)
  const callbacks = useRef({ onChar, onDone })
  callbacks.current = { onChar, onDone }

  useEffect(() => {
    setCount(0)
    return startTyping(text.length, {
      speed,
      delay,
      onProgress: (n) => {
        setCount(n)
        callbacks.current.onChar?.(text[n - 1])
      },
      onDone: () => callbacks.current.onDone?.(),
    })
  }, [text, speed, delay])

  return { shown: text.slice(0, count), done: count >= text.length }
}
