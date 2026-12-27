import test from 'node:test'
import assert from 'node:assert/strict'
import { EMPTY_QUEUE, add, afterTrackEnds, currentTrack, cycleLoopMode, next, previous, remove, select, type Queue } from '../lib/playlist/queue.ts'

const queue = (ids: string, patch: Partial<Queue> = {}): Queue => ({
  ...[...ids].reduce((q, id) => add(q, { id, title: id, url: id }), EMPTY_QUEUE),
  ...patch,
})
const playing = (q: Queue) => currentTrack(q)?.id

test('lặp tất cả đi vòng ở cả hai đầu', () => {
  assert.equal(playing(next(queue('abc', { index: 2 }))), 'a')
  assert.equal(playing(previous(queue('abc'))), 'c')
})

test('lặp một bài: hết bài thì phát lại, bấm chuyển thì vẫn sang bài kế', () => {
  const q = queue('abc', { loopMode: 'one' })
  assert.equal(playing(afterTrackEnds(q)), 'a')
  assert.equal(playing(next(q)), 'b')
})

test('ngẫu nhiên không bao giờ lặp lại bài đang phát', () => {
  const q = queue('abcd', { index: 1, loopMode: 'shuffle' })
  const picked = [0, 0.34, 0.67, 0.999].map((r) => playing(next(q, () => r)))
  assert.deepEqual([...new Set(picked)].sort(), ['a', 'c', 'd'])
})

test('xóa bài phía trước không làm đổi bài đang phát', () => {
  assert.equal(playing(remove(queue('abc', { index: 2 }), 0)), 'c')
})

test('xóa bài đang phát thì sang bài kế, xóa bài cuối thì lùi lại', () => {
  assert.equal(playing(remove(queue('abc', { index: 1 }), 1)), 'c')
  assert.equal(playing(remove(queue('abc', { index: 2 }), 2)), 'b')
})

test('danh sách rỗng hoặc một bài không lỗi', () => {
  assert.equal(playing(next(EMPTY_QUEUE)), undefined)
  assert.equal(playing(remove(queue('a'), 0)), undefined)
  assert.equal(playing(afterTrackEnds(queue('a'))), 'a')
})

test('nút lặp xoay vòng ba chế độ, chọn bài đổi đúng vị trí', () => {
  const q = cycleLoopMode(queue('abc'))
  assert.deepEqual([q.loopMode, cycleLoopMode(q).loopMode, cycleLoopMode(cycleLoopMode(q)).loopMode], ['one', 'shuffle', 'all'])
  assert.equal(playing(select(q, 2)), 'c')
})
