// Return the first support touched by the lower arc, not a bounding box.
// A narrow gap can support a large ball while a smaller one falls through.
export function contact(edges, ball, from, to, only = null) {
  const { x, r } = ball
  let best = null
  for (const edge of edges) {
    if (only && only !== edge) continue
    const local = x - edge.x
    if (local < -r || local > edge.width + r || edge.y > to + r) continue
    const end = Math.min(edge.width - 1, Math.floor(local + r))
    let seat = Infinity,
      side = 0,
      left = Infinity,
      right = Infinity
    for (let i = Math.max(0, Math.ceil(local - r)); i <= end; i++) {
      const offset = local - i
      const drop = Math.sqrt(Math.max(0, r * r - offset * offset))
      const centre = (from + to) / 2 + drop - edge.y
      const h = edge.edge(i, centre, (to - from) / 2 + 0.5)
      const y = edge.y + h - drop
      if (y < from - 0.5 || y > to + 0.5) continue
      if (offset <= 0) left = Math.min(left, y)
      if (offset >= 0) right = Math.min(right, y)
      if (y >= seat) continue
      seat = y
      side = offset / r
    }
    if (!Number.isFinite(seat) || (best && best.y <= seat)) continue
    best = { edge, y: seat, side: Math.abs(left - right) < 0.35 ? 0 : side }
  }
  return best
}

// A ball resting on a steep shoulder accelerates down its tangent.
// Static friction keeps shallow slopes and pixel-sized imperfections stable.
export function downhill(side, gravity, tiers = 0) {
  const friction = tiers ? 0.12 : 0.18
  const slope = Math.abs(side)
  if (slope < friction) return 0
  return (
    Math.sign(side) *
    gravity *
    (slope - friction) *
    Math.sqrt(Math.max(0.15, 1 - slope * slope)) *
    0.72
  )
}
