import './snow.css'
import { advanceClump } from './drift.js'
import { powder } from './dust.js'
import { panel } from './snowroll/panel.js'
import { tuning } from './snowroll/settings.js'
import { historyFor } from './snowroll/history.js'
import {
  groundHistory,
  floorContact,
  setSnowSurfaces,
} from './snowroll/floor.js'
import { letterSnow } from './letter-snow.js'
import { stage } from '../stage.js'

// Apparent diameter, fall speed and opacity by focal plane.
const layers = [
  [1.85, 47, 0.59],
  [3.15, 77, 0.78],
  [5.2, 110, 0.86],
  [11, 168, 0.39],
]

// Bake clusters once. Only the closest flakes fall outside the focal range.
function sprite(level, light) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 48
  const ink = tile.getContext('2d')
  const soft = level === 3
  if (light) {
    const g = ink.createRadialGradient(24, 27, 0, 24, 27, 21)
    g.addColorStop(0, 'rgba(58,89,120,.55)')
    g.addColorStop(1, 'rgba(58,89,120,0)')
    ink.fillStyle = g
    ink.fillRect(0, 0, 48, 48)
  }
  ink.filter = soft ? 'blur(5px)' : level === 2 ? 'blur(1.3px)' : 'blur(2px)'
  ink.fillStyle = '#f6fbff'
  ink.translate(24, 24)
  ink.rotate(Math.random() * Math.PI)
  ink.beginPath()
  for (let i = 0; i < 10; i++) {
    const x = (Math.random() - 0.5) * 17,
      y = (Math.random() - 0.5) * 23
    const r = 4 + Math.random() * 6
    ink.moveTo(x + r, y)
    ink.arc(x, y, r, 0, 2 * Math.PI)
  }
  ink.fill()
  return tile
}

stage('snow', (s) => {
  const { ctx, far, pointer: p } = s
  const random = Math.random
  const letters = letterSnow()
  const dust = powder(s)
  const tiles = [false, true].map((light) =>
    layers.map((_, level) =>
      Array.from({ length: 6 }, () => sprite(level, light)),
    ),
  )
  let flakes = [],
    previous,
    active = false
  function flake(x = random() * s.w, y = -12, vx = 0, vy = 0, plane) {
    const sample = random()
    const level =
      plane ?? (sample < 0.42 ? 0 : sample < 0.78 ? 1 : sample < 0.967 ? 2 : 3)
    const [radius, speed, alpha] = layers[level]
    const scale = 0.65 + random() * 0.8
    return {
      x,
      y,
      vx,
      vy,
      level,
      variant: Math.floor(random() * 6),
      phase: random() * 6.28,
      speed: speed * scale,
      radius: radius * scale,
      alpha: alpha * (0.6 + 0.4 * random()),
    }
  }
  // Use the upstream extension's public event interface without its Claude hooks.
  function send(type, enabled = true) {
    document.dispatchEvent(
      new CustomEvent('snowroll:to-page', {
        detail: JSON.stringify({ type, tuning: { ...tuning, enabled } }),
      }),
    )
  }
  let loose = []
  const fragments = {
    snapshot: () => loose.map((f) => ({ ...f })),
    restore: (value) => {
      loose = value
    },
  }
  const save = historyFor([letters, dust, groundHistory, fragments])
  function scatter(x, y, vx, vy, amount = 2) {
    if (loose.length >= 260) return
    loose.push({
      x,
      y,
      vx,
      vy,
      level: 2,
      mass: Math.min(1.65, amount * 0.35),
      r: 0.6 + random() * 1.45,
    })
  }
  function fallout(dt) {
    ctx.globalAlpha = 0.95
    ctx.fillStyle =
      document.documentElement.dataset.theme === 'light' ? '#84a4c1' : '#f4faff'
    ctx.beginPath()
    loose = loose.filter((f) => {
      const steps = Math.max(
        1,
        Math.ceil((dt * Math.max(120, Math.abs(f.vx), Math.abs(f.vy))) / 3),
      )
      for (let j = 0; j < steps; j++) {
        const old = f.y
        advanceClump(f, dt / steps)
        if (
          f.x < 0 ||
          f.x > s.w ||
          f.y >= s.h ||
          floorContact.land(f) ||
          letters.land(f, old) ||
          dust.land(f, old)
        )
          return false
      }
      ctx.moveTo(f.x + f.r, f.y)
      ctx.arc(f.x, f.y, f.r, 0, 2 * Math.PI)
      return true
    })
    ctx.fill()
  }
  panel((type) => {
    if (!active) return
    if (type === 'tuning') {
      flakes.length = Math.min(flakes.length, count())
      while (flakes.length < count())
        flakes.push(flake(random() * s.w, random() * s.h, 0, 65))
      letters.limit()
    } else {
      save()
      loose = []
      letters[type]()
      dust[type]()
    }
    send(type)
  })
  function remember(e) {
    if (
      !active ||
      e.target.closest?.('.snow-settings') ||
      e
        .composedPath()[0]
        .closest?.('input,textarea,button:not(.sculpture button),a')
    )
      return
    const { clientX: x, clientY: y } = e
    if (
      y > s.h - tuning.ground - 32 ||
      e.target.dataset?.snowroll === 'balls' ||
      Math.abs(y - letters.ledge.y) < 165 ||
      s.surfaces.ledges.some(
        (edge) =>
          x >= edge.x &&
          x <= edge.x + edge.width &&
          Math.abs(
            y - edge.y - edge.edge(Math.floor(x - edge.x), y - edge.y, 26),
          ) < 26,
      )
    )
      save(true)
  }
  window.addEventListener('pointerdown', remember, true)
  window.addEventListener('pointermove', remember, true)
  function resume() {
    if (active) return
    active = true
    send('tuning')
    if (tuning.ground) send('fill')
  }
  function move(e) {
    if (e.target.closest?.('.snow-settings')) {
      previous = null
      return
    }
    const now = e.timeStamp
    const a = previous
    previous = { x: p.x, y: p.y, time: now }
    if (!a || now - a.time > 220) return
    const dx = p.x - a.x,
      dy = p.y - a.y
    const len = Math.hypot(dx, dy)
    if (!len) return
    const speed = Math.min(1, len / Math.max(1, now - a.time))
    // Distance to the swept segment, independent of pointer event frequency.
    for (const f of flakes) {
      const t = Math.max(
        0,
        Math.min(1, ((f.x - a.x) * dx + (f.y - a.y) * dy) / (len * len)),
      )
      const rx = f.x - a.x - t * dx,
        ry = f.y - a.y - t * dy
      const d = Math.hypot(rx, ry)
      if (d > 108) continue
      const impulse = Math.min(len, 55) * (1 - d / 108) ** 2 * (5 + speed * 6)
      f.vx = Math.max(
        -440,
        Math.min(440, f.vx + impulse * (rx / (d + 1) + (0.48 * dx) / len)),
      )
      f.vy = Math.max(
        -300,
        Math.min(
          340,
          f.vy + impulse * (ry / (d + 1) + (0.44 * dy) / len - 0.3),
        ),
      )
    }
    const emit = (x, y, removed) => {
      const push = (dx / len) * speed
      scatter(
        x,
        y,
        push * 245 + (random() - 0.5) * 88,
        -45 - random() * (45 + speed * 128),
        removed,
      )
      if (removed > 3 && random() < 0.38 && flakes.length < count() + 80)
        flakes.push(flake(x, y, push * 110, -60 - random() * 65, 1))
    }
    letters.brush(a, p, emit)
    dust.brush(a, p, emit)
  }
  function fall(f, dt, time, wind, light) {
    const oldY = f.y
    const wave = time * (0.55 + f.speed * 0.005) + f.phase
    f.vx *= Math.exp(-3 * dt)
    f.vy += (f.speed - f.vy) * (1 - Math.exp(-3.8 * dt))
    const air =
      wind +
      13 * Math.sin(f.y * 0.009 + time * 0.74 - f.x * 0.004) +
      6 * Math.cos(f.x * 0.018 + time)

    f.x += dt * (f.vx + air * (0.48 + f.level * 0.32) + Math.sin(wave) * 9)
    f.y += dt * (f.vy + Math.cos(wave * 1.7) * 5)
    if (f.x < -10) f.x += s.w + 20
    if (f.x > s.w + 10) f.x -= s.w + 20
    if (letters.land(f, oldY) || dust.land(f, oldY)) {
      Object.assign(f, flake(random() * s.w, -9, 0, f.speed, f.level))
      return true
    }
    if (f.y >= s.h) {
      if (flakes.length > count()) return false
      Object.assign(f, flake(random() * s.w, -9, 0, f.speed, f.level))
      return true
    }
    if (f.level !== 3 && s.surfaces.hit(f.x, f.y)) return true
    const c = f.level < 2 ? far : ctx
    const size = ((f.radius * tuning.flakeSize) / 100) * (light ? 1.25 : 1)
    const flutter = Math.sin(wave * 2.3)
    const width = size * (0.93 + 0.22 * flutter)
    c.globalAlpha = Math.min(
      1,
      f.alpha * (light ? 1.55 : 1) * (0.88 + 0.12 * flutter),
    )
    c.drawImage(
      tiles[Number(light)][f.level][f.variant],
      f.x - width / 2,
      f.y - size * (0.49 - 0.09 * flutter),
      width,
      size * (0.98 - 0.18 * flutter),
    )
    return true
  }
  // When Amount is off and accumulation is unlinked, keep sampling
  // surface contacts at the ordinary rate without drawing airborne flakes.
  let drift = []
  function draw(dt, time) {
    const light = document.documentElement.dataset.theme === 'light'
    const seconds = time / 1000
    const wind =
      5 + 14 * Math.sin(seconds * 0.46) + 7 * Math.cos(seconds * 1.08)
    letters.locate()
    setSnowSurfaces([...s.surfaces.ledges, letters.ledge])

    flakes = flakes.filter((f) =>
      fall(f, (dt * tuning.flakeSpeed) / 100, seconds, wind, light),
    )
    if (!tuning.linkFlakes && !tuning.flakes && tuning.buildSpeed) {
      const n = Math.ceil(Math.min(1150, Math.max(110, (s.w * s.h) / 1520)))
      while (drift.length < n)
        drift.push(flake(random() * s.w, random() * s.h, 0, 65))
      drift.length = n
      for (const f of drift) {
        const oldY = f.y
        f.y += dt * f.speed
        if (letters.land(f, oldY) || dust.land(f, oldY) || f.y >= s.h)
          Object.assign(f, flake(random() * s.w, -9, 0, 65))
      }
    } else drift = []
    fallout(dt)
    letters.paint(dt)
    dust.paint(dt, (x, y, vx) => scatter(x, y, vx + (random() - 0.5) * 45, 16))
    while (flakes.length < count()) flakes.push(flake())
    ctx.globalAlpha = far.globalAlpha = 1
  }
  function count() {
    return Math.ceil(
      (Math.min(1150, Math.max(110, (s.w * s.h) / 1520)) * tuning.flakes) / 100,
    )
  }
  return {
    draw,
    move,
    resume,
    pause() {
      loose = []
      letters.clear()
      dust.clear()
      active = false
      send('tuning', false)
    },
    release() {
      previous = null
    },
    resize() {
      previous = null
      if (active) send('tuning')
      flakes = Array.from({ length: count() }, () =>
        flake(random() * s.w, random() * s.h, 0, 65),
      )
    },
  }
})
