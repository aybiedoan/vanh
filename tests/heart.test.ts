import test from 'node:test'
import assert from 'node:assert/strict'
import { BEAT_SEC, heartCloud, heartbeat } from '../lib/heart.ts'

const cloud = heartCloud(2000)
const near = (x: number, y: number) => cloud.filter((p) => Math.hypot(p.x - x, p.y - y) < 0.12)

test('khối trái tim cân hai bên, có bề dày và kích thước đã biết', () => {
  const span = (k: 'x' | 'y' | 'z') => [Math.min(...cloud.map((p) => p[k])), Math.max(...cloud.map((p) => p[k]))]
  const [x0, x1] = span('x')
  const [y0, y1] = span('y')
  const [z0, z1] = span('z')
  assert.ok(Math.abs(x0 + x1) < 0.05 && x1 > 1.05 && x1 < 1.2)
  assert.ok(y0 > -1.05 && y0 < -0.9 && y1 > 1.1 && y1 < 1.3)
  assert.ok(z1 > 0.55 && z0 < -0.55)
})

test('có chỗ lõm ở giữa phía trên và mũi nhọn phía dưới', () => {
  assert.equal(near(0, 1.2).length, 0)
  assert.ok(near(0.5, 1.12).length > 0)
  assert.ok(near(0, -0.95).length > 0)
  assert.equal(near(0.7, -0.8).length, 0)
})

test('hướng bề mặt chĩa ra ngoài', () => {
  const front = cloud.filter((p) => p.z > 0.5)
  assert.ok(front.length > 50 && front.every((p) => p.normal.z > 0))
})

test('nhịp tim: đập mạnh, đập nhẹ, rồi nghỉ và lặp lại', () => {
  assert.ok(heartbeat(0.16) > 0.95)
  assert.ok(heartbeat(0.42) > 0.5 && heartbeat(0.42) < 0.65)
  assert.ok(heartbeat(0.9) < 0.01)
  assert.ok(Math.abs(heartbeat(0.16 + BEAT_SEC * 3) - heartbeat(0.16)) < 1e-9)
})
