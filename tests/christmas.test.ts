import test from 'node:test'
import assert from 'node:assert/strict'
import { BAUBLES, treeBox, treeLights } from '../lib/christmas.ts'

for (const [w, h] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900], [2560, 1080]]) {
  test(`${w}×${h}: cây, ngôi sao và quả châu nằm trọn trong màn hình, vùng chạm không đè nhau`, () => {
    const tree = treeBox(w, h)
    const hits = [{ x: 0, up: 1 }, ...BAUBLES].map(({ x, up }) => ({ x: tree.x + x * tree.height, y: tree.y - up * tree.height }))
    for (const { x, y } of hits) assert.ok(x > 26 && x < w - 26 && y > 26 && y < h - 26, `${x},${y}`)
    hits.forEach((a, i) => hits.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 52)))
  })
}

test('cây thon dần về ngọn', () => {
  const widest = (from: number, to: number) =>
    Math.max(...treeLights(2300).filter((l) => l.up >= from && l.up < to).map((l) => l.radius))
  assert.ok(widest(0, 0.25) > widest(0.25, 0.5))
  assert.ok(widest(0.25, 0.5) > widest(0.5, 0.75))
  assert.ok(widest(0.5, 0.75) > widest(0.75, 1))
})
