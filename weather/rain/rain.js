import { sign } from './sign.js'
import { stage } from '../stage.js'

const colors = ['#98faff', '#ff8cda', '#b4adcf', '#c5c3d7', '#ffeeba']
const random = Math.random
const pick = () => colors[Math.floor(random() * colors.length)]

// Generate the city once per layout, then relight individual windows.
function city() {
  const canvas = document.createElement('canvas')
  canvas.className = 'skyline'
  canvas.setAttribute('aria-hidden', 'true')
  const c = canvas.getContext('2d')
  const windows = [],
    beacons = []
  let next = 0
  function build(hero) {
    hero.prepend(canvas)
    const w = (canvas.width = hero.clientWidth)
    const h = (canvas.height = Math.round(hero.clientHeight * 0.36))
    windows.length = beacons.length = 0
    for (let layer = 0; layer < 3; layer++) {
      for (let x = -20; x < w; ) {
        const width = Math.floor(17 + random() * 43)
        const y = Math.round(
          h *
            (0.1 +
              0.2 * layer +
              random() * 0.34 +
              0.39 * Math.sin((Math.PI * x) / w)),
        )
        c.fillStyle = ['#302355', '#1b1841', '#0c0b23'][layer]
        c.fillRect(x, y, width, h - y)
        c.fillRect(x + 6, y - 6, width * 0.4, 6)
        if (random() < 0.32) {
          c.fillRect(x + 10, y - 24, 2, 24)
          beacons.push([x + 10, y - 24])
        }
        const color = pick()
        c.fillStyle = color
        c.globalAlpha = 0.32
        c.fillRect(x, y, width, 1)
        for (let i = x + 5; i < x + width - 4; i += 7) {
          for (let j = y + 6; j < h; j += 9) {
            if (random() > 0.32) continue
            c.globalAlpha = 0.16 + random() * 0.45
            c.fillRect(i, j, 3, 4)
            if (layer === 2) windows.push([i, j, color])
          }
        }
        c.globalAlpha = 1
        if (layer === 2 && width > 54 && random() < 0.45) {
          c.shadowBlur = 10
          c.shadowColor = color
          c.strokeStyle = color
          c.strokeRect(x + 5, y - 14, 32, 10)
          c.fillRect(x + 9, y - 10, 24, 2)
          c.shadowBlur = 0
        }
        x += width + Math.floor(random() * 6)
      }
    }
  }
  return (time) => {
    const hero = document.getElementById('home')
    if (!hero) return
    if (
      !canvas.isConnected ||
      canvas.width !== hero.clientWidth ||
      canvas.height !== Math.round(hero.clientHeight * 0.36)
    )
      build(hero)
    if (time < next) return
    next = time + 160
    if (windows.length) {
      const [x, y, color] = windows[Math.floor(random() * windows.length)]
      c.fillStyle = random() < 0.5 ? color : '#0c0b23'
      c.fillRect(x, y, 3, 4)
    }
    beacons.forEach(([x, y], i) => {
      c.fillStyle = Math.sin(time / 480 + i) > 0.55 ? '#ff5484' : '#4c2950'
      c.fillRect(x, y, 3, 3)
    })
  }
}

sign()
stage('rain', (s) => {
  const { ctx, pointer: p } = s
  const lightCity = city()
  let drops, sparks
  function drop(initial = false) {
    const depth = random()
    return {
      x: random() * (s.w + 0.16 * s.h),
      y: initial ? random() * s.h : -30,
      // Distant streaks pass behind the hero controls.
      distant: depth < 0.56,
      behindTube: depth < 0.2,
      speed: 430 + depth * 690,
      length: 9 + depth * 18,
      alpha: 0.09 + depth * 0.31,
      color: pick(),
    }
  }
  function splash(d, color, drift = 0) {
    const bottom = d.y >= s.h - 1
    for (let i = 0; i < (bottom ? 1 : 3) && sparks.length < 500; i++) {
      sparks.push({
        x: d.x,
        y: d.y,
        vx: (random() - 0.5) * 175 + drift,
        vy: bottom ? -30 - random() * 55 : -45 - random() * 110,
        life: 0.22 + random() * 0.2,
        color,
      })
    }
  }
  function draw(dt, time) {
    lightCity(time)
    const title = document.querySelector('#home h1')?.getBoundingClientRect()
    ctx.lineWidth = 0.95
    ctx.lineCap = 'round'
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i]
      const distance = d.speed * dt
      let hidden = false
      const steps = Math.ceil(distance / 2) || 1
      let spent = false
      for (let n = 0; n < steps; n++) {
        d.y += distance / steps
        d.x -= (0.16 * distance) / steps
        const cursor = Math.hypot(d.x - p.x, d.y - p.y) < 48
        const tube = s.surfaces.hit(d.x, d.y)
        const rim = d.y >= s.h - 1
        if (tube && d.behindTube) {
          hidden = true
          continue
        }
        const ledge = s.surfaces.ledges.some((edge) => {
          if (
            edge.key === 'tube' ||
            d.y < edge.y ||
            d.y > edge.y + edge.radius + 2
          )
            return false
          const h = edge.edge(Math.floor(d.x - edge.x))
          return d.y >= edge.y + h && d.y <= edge.y + h + 2
        })
        if (rim && d.distant) {
          spent = true
          break
        }
        if (cursor || tube || rim || ledge || (!d.distant && s.hit(d.x, d.y))) {
          if (tube || rim) {
            const tilt =
              Number(s.surfaces.hit(d.x - 4, d.y)) -
              Number(s.surfaces.hit(d.x + 4, d.y))
            splash(d, tube ? '#c4eaff' : d.color, tilt * 85)
            spent = true
            break
          }
          const neon =
            title &&
            d.y + s.top >= title.top &&
            d.y + s.top < title.bottom &&
            !cursor
          splash(d, neon ? colors[Number(d.x < s.w / 2)] : d.color)
          spent = true
          break
        }
      }
      if (spent || d.y > s.h + d.length || d.x < 0) {
        drops[i] = drop()
        continue
      }
      if (hidden) continue
      ctx.globalAlpha = d.alpha
      ctx.strokeStyle = d.color
      ctx.beginPath()
      ctx.moveTo(d.x, d.y)
      ctx.lineTo(d.x + d.length * 0.16, d.y - d.length)
      ctx.stroke()
    }
    sparks = sparks.filter((a) => (a.life -= dt) > 0)
    for (const a of sparks) {
      a.vy += dt * 520
      a.y += a.vy * dt
      a.x += a.vx * dt
      ctx.fillStyle = a.color
      ctx.globalAlpha = Math.min(0.95, a.life * 4)
      if (!s.surfaces.hit(a.x, a.y)) ctx.fillRect(a.x, a.y, 1.9, 1.9)
    }
    ctx.globalAlpha = 1
  }
  return {
    draw,
    resize() {
      drops = Array.from(
        { length: Math.max(60, Math.min(460, (s.w * s.h) / 3600)) },
        () => drop(true),
      )
      sparks = []
    },
  }
})
