// Transfer powder downhill only when the free surface exceeds its angle
// of repose. A discontinuity in the support is a gap, never a bridge.
export function settle(base, depth, dt) {
  const rate = 0.48 * (1 - Math.exp(-34 * dt))
  let moved = false
  for (let i = 1; i < depth.length; i++) {
    if (
      !(depth[i] || depth[i - 1]) ||
      !(Math.abs(base[i] - base[i - 1]) <= 1.5)
    )
      continue
    const delta = base[i] - depth[i] - base[i - 1] + depth[i - 1]
    const amount = (Math.abs(delta) - 0.56) * rate
    if (amount < 0.002) continue
    const from = delta > 0 ? i - 1 : i
    if (!depth[from]) continue
    const mass = Math.min(depth[from], amount)
    depth[from] -= mass
    depth[2 * i - 1 - from] += mass
    moved = true
  }
  return moved
}

// Smooth the rasterized silhouette without softening gaps between letters.
// Render a shaded contact edge and a soft white crown along each drift.
export function paintDrift(ctx, base, depth, left, top, light) {
  const smooth = (i, sign) => {
    const j = i + sign
    return depth[j] && Math.abs(base[i] - base[j]) < 3 ? j : i
  }
  ctx.save()
  ctx.translate(left, top)
  let start = 0
  while (start < depth.length) {
    if (!(depth[start] > 0.08)) {
      start++
      continue
    }
    let end = start
    let peak = 0
    while (
      end < depth.length &&
      depth[end] > 0.08 &&
      (end === start || Math.abs(base[end] - base[end - 1]) < 3)
    ) {
      peak = Math.max(peak, depth[end++])
    }
    ctx.globalAlpha = Math.min(1, peak * 1.35)
    const crown = new Path2D()
    const underside = new Path2D()
    for (let i = start; i < end; i++) {
      const a = smooth(i, -1),
        b = smooth(i, 1)
      const h = (base[a] + 2 * base[i] + base[b]) / 4
      const d = (depth[a] + 2 * depth[i] + depth[b]) / 4
      const taper = Math.min(1, Math.sqrt(Math.min(i - start + 1, end - i) / 3))
      crown.lineTo(i + 0.5, h - d * taper)
      underside.lineTo(i + 0.5, h + 0.35)
    }
    const patch = new Path2D(crown)
    for (let i = end - 1; i >= start; i--) patch.lineTo(i + 0.5, base[i] + 0.6)
    patch.closePath()
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.strokeStyle = light ? '#55789899' : '#7092ad88'
    ctx.lineWidth = 1.6
    ctx.stroke(underside)
    ctx.fillStyle = light ? '#e4f2ff' : '#deebfb'
    ctx.fill(patch)
    ctx.lineWidth = Math.min(2.5, peak * 0.65 + 0.45)
    ctx.strokeStyle = '#fff'
    ctx.stroke(crown)
    start = end
  }
  ctx.restore()
}

export function advanceClump(f, dt) {
  f.vx *= Math.exp(-1.9 * dt)
  f.vy += (630 - f.vy) * (1 - Math.exp(-2.1 * dt))
  f.x += f.vx * dt
  f.y += f.vy * dt
}
