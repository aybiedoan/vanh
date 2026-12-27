import test from 'node:test'
import assert from 'node:assert/strict'
import { STAR_HIT, layoutStars, nearestStars } from '../lib/star-layout.ts'

for (const [w, h] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900], [2560, 1080]]) {
  test(`${w}×${h}: đủ 46 sao, vùng chạm không đè nhau và không chạm mép hay hàng nút`, () => {
    const stars = layoutStars(46, w, h)
    const half = STAR_HIT / 2
    assert.equal(stars.length, 46)
    stars.forEach((s, i) => {
      assert.ok(s.x >= half && s.x <= w - half, `sao ${i} x=${s.x}`)
      assert.ok(s.y >= 62 + half && s.y <= h - half, `sao ${i} y=${s.y}`)
      stars.slice(i + 1).forEach((t) => {
        const apart = Math.max(Math.abs(s.x - t.x), Math.abs(s.y - t.y))
        assert.ok(apart >= STAR_HIT - 0.001, `sao ${i} cách sao khác ${apart}`)
      })
    })
  })

  test(`${w}×${h}: phần ba nào của bầu trời cũng có sao`, () => {
    const stars = layoutStars(46, w, h)
    for (let k = 0; k < 3; k++) {
      const n = stars.filter((s) => s.y >= (h * k) / 3 && s.y < (h * (k + 1)) / 3).length
      assert.ok(n >= 6, `phần ${k + 1} chỉ có ${n} sao`)
    }
  })
}

for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1440, 900]]) {
  test(`${w}×${h}: sao sáng trải ra cả hai nửa trái phải`, () => {
    const left = layoutStars(46, w, h).filter((s) => s.bright && s.x < w / 2).length
    assert.equal(left, 3)
  })
}

test('có đúng 6 sao sáng và chúng sáng hơn mọi sao còn lại', () => {
  const stars = layoutStars(46, 390, 844)
  const bright = stars.filter((s) => s.bright).map((s) => s.magnitude)
  assert.equal(bright.length, 6)
  assert.ok(Math.min(...bright) > Math.max(...stars.filter((s) => !s.bright).map((s) => s.magnitude)))
})

test('sao gần nhất không tính chính nó', () => {
  const at = (x: number) => ({ x, y: 0, magnitude: 0, bright: false, tint: 0 })
  const stars = [at(0), at(10), at(30), at(100)]
  assert.deepEqual(nearestStars(stars, stars[1], 2), [0, 2])
})
