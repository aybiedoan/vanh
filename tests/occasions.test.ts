import test from 'node:test'
import assert from 'node:assert/strict'
import { isOccasion } from '../lib/occasions.ts'

test('ngày tính theo giờ Việt Nam, đúng từ 0h đến hết ngày', () => {
  assert.equal(isOccasion('confession', new Date('2027-06-13T23:59:59+07:00')), false)
  assert.equal(isOccasion('confession', new Date('2027-06-14T00:00:00+07:00')), true)
  assert.equal(isOccasion('confession', new Date('2027-06-14T23:59:59+07:00')), true)
  assert.equal(isOccasion('confession', new Date('2027-06-15T00:00:00+07:00')), false)
})

test('lời chúc 1/6 lặp lại hằng năm', () => {
  assert.equal(isOccasion('greeting', new Date('2026-06-01T09:00:00+07:00')), true)
  assert.equal(isOccasion('greeting', new Date('2030-06-01T09:00:00+07:00')), true)
})

test('sinh nhật chỉ hiện trong năm 2026', () => {
  assert.equal(isOccasion('birthday', new Date('2026-09-26T12:00:00+07:00')), true)
  assert.equal(isOccasion('birthday', new Date('2027-09-26T12:00:00+07:00')), false)
})
