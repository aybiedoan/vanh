const KEY = 'showroom_seen_photos'

export function readSeenPhotos(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch (err) {
    console.warn('Không đọc được danh sách ảnh đã xem:', err)
    return []
  }
}

export function saveSeenPhotos(images: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(images))
  } catch (err) {
    console.warn('Không lưu được danh sách ảnh đã xem:', err)
  }
}
