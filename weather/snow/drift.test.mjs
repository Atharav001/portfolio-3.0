import { test } from 'node:test'
import assert from 'node:assert/strict'
import { settle, advanceClump } from './drift.js'

test('a mound spreads without losing mass or bridging an opening', () => {
  const pile = [0, 0, 9, 0, 0]
  for (let i = 0; i < 80; i++) settle([0, 0, 0, Infinity, 0], pile, 1 / 60)
  assert.ok(pile[0] > 0 && pile[2] > pile[0])
  assert.ok(Math.abs(pile.reduce((a, b) => a + b) - 9) < 1e-6)
  assert.deepEqual(pile.slice(3), [0, 0])
})
test('powder slides down a slope and rests on a shallow surface', () => {
  const pile = [3, 3, 3]
  assert.equal(settle([0, 0.25, 0.5], pile, 0.02), false)
  settle([0, 1, 2], pile, 0.02)
  assert.ok(pile[2] > pile[0])
})
test('ejected snow rises, slows horizontally and falls back', () => {
  const f = { x: 0, y: 0, vx: 180, vy: -155 }
  advanceClump(f, 1 / 60)
  assert.ok(f.y < 0)
  for (let i = 0; i < 30; i++) advanceClump(f, 1 / 60)
  assert.ok(f.x > 0 && f.vx < 90 && f.y > 0 && f.vy > 0)
})
