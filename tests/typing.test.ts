import test from 'node:test'
import assert from 'node:assert/strict'
import { startTyping } from '../lib/typing.ts'

function record(length: number, delay = 0) {
  const log: (number | 'done')[] = []
  const cancel = startTyping(length, { speed: 40, delay, onProgress: (n) => log.push(n), onDone: () => log.push('done') })
  return { log, cancel }
}

test('gõ từng chữ theo tốc độ và báo xong đúng một lần', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { log } = record(3, 200)
  t.mock.timers.tick(239)
  assert.deepEqual(log, [])
  t.mock.timers.tick(1)
  assert.deepEqual(log, [1])
  for (let i = 0; i < 10; i++) t.mock.timers.tick(40)
  assert.deepEqual(log, [1, 2, 3, 'done'])
})

test('hủy giữa chừng thì dừng hẳn', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { log, cancel } = record(3)
  t.mock.timers.tick(40)
  cancel()
  for (let i = 0; i < 10; i++) t.mock.timers.tick(40)
  assert.deepEqual(log, [1])
})

test('văn bản rỗng báo xong luôn', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { log } = record(0)
  t.mock.timers.tick(40)
  assert.deepEqual(log, ['done'])
})
