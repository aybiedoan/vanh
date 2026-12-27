import test from 'node:test'
import assert from 'node:assert/strict'
import { bookPoint, farthestCorner } from '../lib/book-light.ts'

const rounded = (w: number, h: number) => {
  const { x, y } = bookPoint(w, h)
  return [Math.round(x), Math.round(y)]
}

test('đúng tỉ lệ video thì quyển sách ở 56% ngang, 72% dọc', () => {
  assert.deepEqual(rounded(1280, 720), [721, 515])
})

test('màn dọc bị cắt hai bên nhưng tâm sáng vẫn theo quyển sách', () => {
  assert.deepEqual(rounded(390, 844), [290, 603])
})

test('màn rất rộng bị cắt trên dưới', () => {
  assert.deepEqual(rounded(2560, 720), [1441, 670])
})

test('góc xa nhất tính từ quyển sách', () => {
  assert.equal(farthestCorner(300, 400, { x: 300, y: 400 }), 500)
})
