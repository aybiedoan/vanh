import test from 'node:test'
import assert from 'node:assert/strict'
import { INITIAL_CYCLE, cycleReducer, planRemaining, type CycleEvent, type CycleState } from '../lib/pomodoro/cycle.ts'

const run = (s: CycleState, ...events: CycleEvent[]) => events.reduce(cycleReducer, s)
const finish = (s: CycleState) =>
  run(s, { type: 'startOrPause', now: 0 }, { type: 'tick', now: 10 * 60 * 60 * 1000 })

test('nghỉ dài đến đúng sau phiên tập trung thứ 4, và lặp lại ở vòng sau', () => {
  let s = INITIAL_CYCLE
  const breaks: string[] = []
  for (let i = 0; i < 8; i++) {
    s = finish(s)
    breaks.push(s.mode)
    s = finish(s)
    assert.equal(s.mode, 'pomodoro')
  }
  const round = ['short_break', 'short_break', 'short_break', 'long_break']
  assert.deepEqual(breaks, [...round, ...round])
  assert.equal(s.completions, 16)
})

test('tạm dừng giữ nguyên thời gian còn lại dù để lâu', () => {
  const paused = run(INITIAL_CYCLE, { type: 'startOrPause', now: 0 }, { type: 'startOrPause', now: 60_000 })
  assert.equal(paused.secondsLeft, 24 * 60)
  const resumed = run(paused, { type: 'startOrPause', now: 9_000_000 }, { type: 'tick', now: 9_001_000 })
  assert.equal(resumed.secondsLeft, 24 * 60 - 1)
})

test('bỏ qua không tính là hoàn thành phiên', () => {
  const s = run(INITIAL_CYCLE, { type: 'startOrPause', now: 0 }, { type: 'skip' })
  assert.deepEqual([s.mode, s.status, s.pomodoroCount, s.completions], ['short_break', 'idle', 0, 0])
})

test('tự bắt đầu giờ nghỉ khi bật cài đặt', () => {
  const s = finish(run(INITIAL_CYCLE, { type: 'updateSettings', patch: { autoStartBreaks: true } }))
  assert.deepEqual([s.mode, s.status, s.secondsLeft], ['short_break', 'running', 300])
})

test('hết phiên thì cộng pomodoro cho đúng task đang chọn', () => {
  const s = finish(run(INITIAL_CYCLE,
    { type: 'addTask', id: 'a', title: ' Toán ', estPomodoros: 2 },
    { type: 'addTask', id: 'b', title: 'Văn', estPomodoros: 1 },
    { type: 'setActiveTask', id: 'a' }))
  assert.deepEqual(s.tasks.map((t) => [t.title, t.actPomodoros]), [['Toán', 1], ['Văn', 0]])
})

test('đổi thời lượng khi đang chạy không làm nhảy đồng hồ', () => {
  const running = run(INITIAL_CYCLE, { type: 'startOrPause', now: 0 }, { type: 'tick', now: 5000 })
  assert.equal(run(running, { type: 'updateSettings', patch: { pomodoro: 50 } }).secondsLeft, 1495)
  assert.equal(run(INITIAL_CYCLE, { type: 'updateSettings', patch: { pomodoro: 50 } }).secondsLeft, 3000)
})

test('giờ xong dự kiến tính cả nghỉ ngắn và nghỉ dài', () => {
  const s = run(INITIAL_CYCLE, { type: 'addTask', id: 'a', title: 'Toán', estPomodoros: 5 })
  const { totalRemaining, finishAt } = planRemaining(s, 0)
  assert.equal(totalRemaining, 5)
  assert.equal(finishAt!.getTime() / 60_000, 5 * 25 + 3 * 5 + 15)
})
