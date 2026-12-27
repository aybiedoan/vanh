const KEY = 'showroom_has_seen_greeting'

export function hasSeenGreeting(): boolean {
  try {
    return localStorage.getItem(KEY) === 'true'
  } catch (err) {
    console.warn('Không đọc được trạng thái đã xem lời chúc:', err)
    return false
  }
}

export function markGreetingSeen(): void {
  try {
    localStorage.setItem(KEY, 'true')
  } catch (err) {
    console.warn('Không lưu được trạng thái đã xem lời chúc:', err)
  }
}
