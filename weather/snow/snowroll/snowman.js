// Portfolio addition. A stack is one grounded body with removable upper tiers.
export function tiers(base, center) {
  const parts = [{ ...center, r: base.r }]
  for (const r of base.tiers ?? []) {
    const lower = parts.at(-1)
    parts.push({ x: center.x, y: lower.y - 0.81 * (lower.r + r), r })
  }
  return parts
}

export function drawSnowman(ctx, base, center, pointer, drawBall, look) {
  const parts = tiers(base, center)
  const head = parts.at(-1)
  const body = parts.at(-2)
  const three = parts.length === 3
  function circle(x, y, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fill()
  }
  function line(x, y, ex, ey, width, color) {
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(ex, ey)
    ctx.stroke()
  }
  ctx.save()
  const wood = '#844934'
  for (const side of [-1, 1]) {
    const { x, y, r } = body
    line(
      x + side * r * 0.74,
      y,
      x + side * r * 1.56,
      y - r * 0.54,
      r * 0.126,
      wood,
    )
    line(
      x + side * r * 1.27,
      y - r * 0.34,
      x + side * r * 1.29,
      y - r * 0.66,
      r * 0.105,
      wood,
    )
  }
  for (const part of parts.slice(1))
    drawBall(part.x, part.y, { r: part.r, spin: 0 }, look)
  const ink = '#282433'
  const { x, y, r } = head
  const dx = (pointer?.x ?? x) - x,
    dy = (pointer?.y ?? y) - y
  const reach = Math.max(54, Math.hypot(dx, dy))
  const gazeX = dx / reach,
    gazeY = dy / reach
  for (const part of parts.slice(0, -1)) {
    for (const t of [-0.17, 0.22])
      circle(x, part.y + part.r * t, part.r * 0.095, ink)
  }
  if (three) {
    const neck = y + r * 0.67
    const red = '#d13c32'
    line(x + r * 0.34, neck, x + r * 0.76, neck + r * 1.04, r * 0.39, red)
    line(
      x + r * 0.58,
      neck + r * 0.85,
      x + r * 0.85,
      neck + r * 0.74,
      r * 0.1,
      '#ffab70',
    )
    line(x - r * 0.82, neck, x + r * 0.82, neck, r * 0.4, red)
    line(
      x - r * 0.72,
      neck - r * 0.08,
      x + r * 0.69,
      neck - r * 0.08,
      r * 0.09,
      '#ff7053',
    )
  }
  ctx.translate(x + gazeX * r * 0.24, y + gazeY * r * 0.15)
  ctx.scale(r, r)
  for (const side of [-1, 1]) {
    circle(0.34 * side, -0.18, 0.135, ink)
    circle(0.34 * side - 0.03, -0.215, 0.036, 'white')
  }
  ctx.fillStyle = '#f57926'
  ctx.beginPath()
  ctx.moveTo(-0.09, -0.03)
  ctx.lineTo(0.16 + 0.53 * gazeX, 0.11 + 0.13 * gazeY)
  ctx.lineTo(-0.05, 0.19)
  ctx.fill()
  circle(0, 0.072, 0.111, '#f57926')
  for (let i = -2; i <= 2; i++)
    circle(i * 0.155, 0.41 - 0.032 * i * i, 0.052, ink)
  ctx.restore()
}
