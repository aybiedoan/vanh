/** Kích thước home.mp4 và vị trí quyển sách phát sáng trong khung hình đó (tỉ lệ 0..1). */
const VIDEO = { width: 1280, height: 720 }
const BOOK = { x: 0.563, y: 0.715 }

/** Vị trí quyển sách trên màn hình khi video phủ kín kiểu `object-cover`. */
export function bookPoint(width: number, height: number) {
  const scale = Math.max(width / VIDEO.width, height / VIDEO.height)
  return {
    x: width / 2 + (BOOK.x - 0.5) * VIDEO.width * scale,
    y: height / 2 + (BOOK.y - 0.5) * VIDEO.height * scale,
  }
}

export function farthestCorner(width: number, height: number, from: { x: number; y: number }) {
  return Math.hypot(Math.max(from.x, width - from.x), Math.max(from.y, height - from.y))
}
