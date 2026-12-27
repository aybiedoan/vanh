import test from 'node:test'
import assert from 'node:assert/strict'
import { holdPlaylist, registerPlaylist } from '../lib/audio/background.ts'

function fakePlaylist(playing: boolean) {
  const p = {
    playing,
    pause: () => { const was = p.playing; p.playing = false; return was },
    resume: () => { p.playing = true },
  }
  return p
}

test('nhường nhạc rồi phát tiếp khi được trả lại', () => {
  const p = fakePlaylist(true)
  const unregister = registerPlaylist(p)
  const release = holdPlaylist()
  assert.equal(p.playing, false)
  release()
  assert.equal(p.playing, true)
  unregister()
})

test('không tự phát nếu trước đó người dùng đã tạm dừng', () => {
  const p = fakePlaylist(false)
  const unregister = registerPlaylist(p)
  holdPlaylist()()
  assert.equal(p.playing, false)
  unregister()
})

test('hai nơi cùng giữ thì chờ cả hai trả, trả thừa không ảnh hưởng', () => {
  const p = fakePlaylist(true)
  const unregister = registerPlaylist(p)
  const a = holdPlaylist()
  const b = holdPlaylist()
  a(); a()
  assert.equal(p.playing, false)
  b()
  assert.equal(p.playing, true)
  unregister()
})

test('playlist đã gỡ thì không còn bị gọi', () => {
  const old = fakePlaylist(true)
  registerPlaylist(old)()
  holdPlaylist()()
  assert.equal(old.playing, true)
})
