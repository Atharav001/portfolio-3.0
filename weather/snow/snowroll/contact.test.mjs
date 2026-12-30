import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contact, downhill } from './contact.js'
const ledge = {
  x: 0,
  y: 100,
  width: 101,
  edge: (i) => (Math.abs(i - 50) < 6 ? Infinity : 0),
}
test('a wide ball can bridge a gap, a smaller one falls through', () => {
  const wide = contact([ledge], { r: 10, x: 50 }, 80, 100)
  assert.equal(wide.y, 92)
  assert.equal(wide.side, 0)
  assert.equal(contact([ledge], { r: 4, x: 50 }, 80, 100), null)
})
test('a swept drop reaches the highest ledge first', () => {
  const hit = contact([ledge, { ...ledge, y: 45 }], { r: 8, x: 12 }, -20, 140)
  assert.equal(hit.y, 37)
})
test('the previous support disappears even if a different shelf is nearby', () => {
  assert.equal(contact([{ ...ledge }], { r: 8, x: 12 }, 90, 99, ledge), null)
})
test('friction resists shallow slopes and steep edges accelerate downhill', () => {
  assert.equal(downhill(0.08, 1500), 0)
  assert.ok(downhill(-0.6, 1500) < 0)
  assert.ok(downhill(0.6, 1500) > 0)
})
