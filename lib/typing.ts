export type TypingOptions = {
  /** Thời gian giữa hai chữ, tính bằng ms. */
  speed: number
  delay?: number
  onProgress: (count: number) => void
  onDone: () => void
}

/** Gõ dần `length` ký tự. Trả về hàm hủy; sau khi hủy không callback nào chạy nữa. */
export function startTyping(length: number, { speed, delay = 0, onProgress, onDone }: TypingOptions) {
  let count = 0
  const type = () => {
    if (count < length) onProgress(++count)
    if (count < length) timer = setTimeout(type, speed)
    else onDone()
  }
  let timer = setTimeout(type, delay + speed)
  return () => clearTimeout(timer)
}
