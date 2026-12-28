import { stage } from '../stage.js'

stage('snow', (s) => {
  const { ctx, pointer: p } = s
  const random = Math.random
  const piles = new Map()
  let flakes = [],
    balls = [],
    held,
    previous,
    rate = 0
  const key = (x, y) => Math.floor(y / 3) * 100000 + Math.floor(x / 3)
  const blocked = (x, y) =>
    y >= s.h ||
    Math.hypot(x - p.x, y - p.y) < 10 ||
    s.hit(x, y) ||
    piles.has(key(x, y))
  const near = (x, y, b, r) => Math.hypot(x - b.x, y - b.y) < r

  function flake(x = random() * s.w, y = -4, vx = 0, vy = 0) {
    const size = 0.75 + random() * 1.45
    return { x, y, vx, vy, size, phase: random() * 6.28 }
  }
  function burst(b) {
    for (let i = 0; i < b.r * 2; i++)
      flakes.push(flake(b.x, b.y, (random() - 0.5) * 280, -random() * 190))
  }
  function settle(f) {
    let x = Math.floor(f.x / 3) * 3 + 1.5
    let y = Math.floor(f.y / 3) * 3 + 1.5
    while (y > 0 && blocked(x, y)) y -= 3
    // Let a grain slip down either flank before it freezes.
    const side = random() < 0.5 ? 3 : -3
    for (const dx of [side, -side]) {
      if (!blocked(x + dx, y) && !blocked(x + dx, y + 3)) {
        Object.assign(f, { x: x + dx, y, vy: 45, vx: dx * 4 })
        return true
      }
    }
    if (y > 0 && piles.size < 18000) piles.set(key(x, y), { x, y })
    return false
  }
  function circle(x, y, r) {
    ctx.moveTo(x + r, y)
    ctx.arc(x, y, r, 0, Math.PI * 2)
  }
  function move(e) {
    const now = performance.now()
    const from = previous && now - previous.t < 120 ? previous : p
    const dx = p.x - from.x,
      dy = p.y - from.y
    const dt = Math.max(10, now - from.t || 16) / 1000
    previous = { x: p.x, y: p.y, t: now }
    if (!held && p.down) held = balls.find((b) => near(p.x, p.y, b, b.r + 6))
    if (
      !held &&
      p.down &&
      e.target.closest('.sculpture') &&
      Math.abs(p.x - s.w / 2) < s.h * 0.24
    )
      return
    if (!held && p.down && e.type === 'pointerdown' && balls.length < 24) {
      held = { x: p.x, y: p.y, r: 5, vx: 0, vy: 0 }
      balls.push(held)
    }
    if (!held && !dx && !dy) return
    for (const [id, g] of piles) {
      const u = Math.max(
        0,
        Math.min(
          1,
          ((g.x - from.x) * dx + (g.y - from.y) * dy) /
            (dx * dx + dy * dy || 1),
        ),
      )
      if (!near(from.x + u * dx, from.y + u * dy, g, held ? held.r + 10 : 17))
        continue
      piles.delete(id)
      if (held) held.r = Math.sqrt(held.r ** 2 + 3)
      else
        flakes.push(
          flake(
            g.x,
            g.y,
            Math.sign(dx || g.x - p.x) * (60 + random() * 130),
            -40 - random() * 130,
          ),
        )
    }
    if (held) {
      const limit = (v) => Math.max(-750, Math.min(750, v))
      Object.assign(held, {
        x: p.x,
        y: p.y,
        vx: limit(dx / dt),
        vy: limit(dy / dt),
      })
      if (held.r > 34) {
        burst(held)
        balls.splice(balls.indexOf(held), 1)
        held = null
      }
    }
  }
  function release() {
    if (held && performance.now() - previous.t > 90) held.vx = held.vy = 0
    held = null
    previous = null
  }

  function roll(b, dt) {
    if (b === held) return true
    b.vy += 740 * dt
    const steps = Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 2) || 1
    for (let i = 0; i < steps; i++) {
      b.x += (b.vx * dt) / steps
      b.y += (b.vy * dt) / steps
      if (b.x < b.r || b.x > s.w - b.r) {
        b.vx *= -0.55
        b.x = Math.max(b.r, Math.min(s.w - b.r, b.x))
      }
      if (b.vy < 0) continue
      const base = balls.find(
        (a) =>
          a !== b &&
          a !== held &&
          !a.head &&
          a.y > b.y &&
          near(b.x, b.y, a, a.r + b.r) &&
          Math.abs(a.x - b.x) < a.r,
      )
      if (base || blocked(b.x, b.y + b.r)) {
        if (b.vy > 820) {
          burst(b)
          return false
        }
        if (base) {
          base.head = Math.min(b.r, base.r * 0.84)
          return false
        }
        while (b.y > 0 && blocked(b.x, b.y + b.r)) b.y--
        b.vy = b.vy > 135 ? -b.vy * 0.26 : 0
        b.vx *= Math.exp(-3 * dt)
        break
      }
    }
    return true
  }
  function fall(f, dt, time) {
    f.vx *= Math.exp(-2 * dt)
    f.vy = Math.min(35 * f.size, f.vy + 310 * dt)
    f.x += (f.vx + 13 * Math.sin(time / 940 + f.phase)) * dt
    if (f.x < 0 || f.x >= s.w) return false
    const steps = Math.ceil(Math.abs(dt * f.vy) / 1.5) || 1
    for (let i = 0; i < steps; i++) {
      f.y += (dt * f.vy) / steps
      if (f.vy <= 0) continue
      if (near(f.x, f.y, p, 10) && f.y <= p.y) {
        f.y -= 1
        return settle(f)
      }
      if (blocked(f.x, f.y)) return settle(f)
    }
    return true
  }
  function draw(dt, time) {
    const light = document.documentElement.dataset.theme === 'light'
    const white = light ? '#b0c6df' : '#f2f7ff'
    ctx.fillStyle = white
    ctx.beginPath()
    for (const [id, g] of piles) {
      if (!blocked(g.x, g.y + 3) && !near(g.x, g.y + 3, p, 11)) {
        piles.delete(id)
        flakes.push(flake(g.x, g.y))
      } else circle(g.x, g.y, 1.92)
    }
    ctx.fill()
    rate += (dt * s.w) / 62
    while (rate >= 1) {
      flakes.push(flake())
      rate--
    }
    balls = balls.filter((b) => roll(b, dt))
    flakes = flakes.slice(-2400).filter((f) => fall(f, dt, time))
    for (const f of flakes) {
      ctx.globalAlpha = 0.2 + 0.32 * f.size
      ctx.beginPath()
      circle(f.x, f.y, f.size)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    for (const b of balls) {
      ctx.fillStyle = white
      ctx.beginPath()
      circle(b.x, b.y, b.r)
      if (b.head) circle(b.x, b.y - b.r - b.head * 0.75, b.head)
      ctx.fill()
      if (!b.head) continue
      const y = b.y - b.r - b.head * 0.75
      ctx.fillStyle = '#172432'
      ctx.beginPath()
      for (const side of [-1, 1]) circle(b.x + side * b.head * 0.35, y - 1, 1)
      circle(b.x, b.y, 1.2)
      ctx.fill()
      ctx.fillStyle = '#ee854b'
      ctx.fillRect(b.x - 1, y + 1, b.head * 0.75, 2)
    }
  }
  return {
    draw,
    move,
    release,
    resize() {
      release()
      balls = []
      piles.clear()
      flakes = Array.from({ length: Math.min(380, (s.w * s.h) / 4000) }, () =>
        flake(random() * s.w, random() * s.h),
      )
    },
    scroll() {
      for (const g of piles.values()) {
        if (random() < 0.25)
          flakes.push(flake(g.x, g.y, (random() - 0.5) * 120, -random() * 120))
      }
      piles.clear()
      balls = []
      release()
    },
  }
})
