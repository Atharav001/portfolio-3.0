import { tuning, buildup } from './snowroll/settings.js'
import { paintDrift, settle } from './drift.js'

export function powder(state) {
  const deposits = new Map()
  function profile(edge) {
    let pack = deposits.get(edge)
    if (!pack || pack.base.length !== edge.width) {
      pack = {
        base: new Float32Array(edge.width).fill(Infinity),
        depth: new Float32Array(edge.width),
      }
      deposits.set(edge, pack)
    }
    return pack
  }
  function capacity(edge, i) {
    const scale = edge.key === 'tube' ? 3.8 : 5.5
    return (
      ((scale * tuning.height) / 100) *
      (0.84 + 0.13 * Math.cos(i * 0.11) + 0.07 * Math.sin(i * 0.39))
    )
  }
  function land(f, oldY) {
    if (f.vy < 0 || f.level === 3) return false
    for (const edge of state.surfaces.ledges) {
      const i = Math.floor(f.x - edge.x)
      if (i < 0 || i >= edge.width || f.y < edge.y - 56) continue
      const existing = deposits.get(edge)
      const offset = existing?.depth[i] || 0
      const h = edge.edge(i, f.y - edge.y + offset, 12)
      if (!Number.isFinite(h)) continue
      const surface = edge.y + h - offset
      if (oldY > surface + 1 || f.y < surface) continue
      const slope = (edge.edge(i + 2, h, 6) - edge.edge(i - 2, h, 6)) / 4
      if (!Number.isFinite(slope) || Math.abs(slope) > 1.1) continue
      const { base, depth } = profile(edge)
      const gain =
        f.mass ??
        (buildup() / (tuning.flakes / 100 || 1)) * (0.68 + f.level * 0.29)
      for (let k = Math.max(0, i - 4); k < Math.min(edge.width, i + 5); k++) {
        const y = edge.edge(k, h, 5)
        if (!Number.isFinite(y) || Math.abs(y - h) > 4) continue
        base[k] = y
        depth[k] = Math.min(
          capacity(edge, k),
          depth[k] + gain * (1 - Math.abs(k - i) / 5),
        )
      }
      return true
    }
    return false
  }
  function brush(a, b, emit) {
    const dx = b.x - a.x,
      dy = b.y - a.y
    for (const [edge, { base, depth }] of deposits) {
      for (let i = 0; i < depth.length; i++) {
        if (!depth[i]) continue
        const x = edge.x + i,
          y = edge.y + base[i] - depth[i]
        const t = Math.min(
          1,
          Math.max(
            0,
            ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1),
          ),
        )
        const d = Math.hypot(x - a.x - t * dx, y - a.y - t * dy)
        if (d >= 17) continue
        const removed = depth[i] * Math.min(1, (17 - d) / 8)
        depth[i] -= removed
        if (Math.random() < removed * 0.13) emit(x, y, removed)
      }
    }
  }
  function paint(dt, shed) {
    state.far.globalAlpha = 1
    for (const [edge, { base, depth }] of deposits) {
      if (
        !state.surfaces.ledges.includes(edge) ||
        depth.length !== edge.width
      ) {
        deposits.delete(edge)
        continue
      }
      for (let i = 0; i < depth.length; i++) {
        if (!depth[i]) continue
        const next = edge.edge(i, base[i], 8)
        const slope =
          (edge.edge(i + 2, next, 6) - edge.edge(i - 2, next, 6)) / 4
        if (
          !Number.isFinite(next) ||
          !Number.isFinite(slope) ||
          Math.abs(slope) > 1.12
        ) {
          if (Math.random() < depth[i] * 0.12)
            shed(edge.x + i, edge.y + base[i], Math.sign(slope || 0) * 70)
          depth[i] = 0
          base[i] = Infinity
          continue
        }
        base[i] = next
        depth[i] = Math.min(depth[i], capacity(edge, i))
      }
      settle(base, depth, dt)
      paintDrift(
        state.far,
        base,
        depth,
        edge.x,
        edge.y,
        document.documentElement.dataset.theme === 'light',
      )
    }
  }
  function fill() {
    for (const edge of state.surfaces.ledges) {
      const { base, depth } = profile(edge)
      for (let i = 0; i < depth.length; i++) {
        base[i] = edge.edge(i, edge.width / 2, edge.width / 2)
        depth[i] = Number.isFinite(base[i]) ? capacity(edge, i) : 0
      }
    }
  }
  return {
    paint,
    land,
    brush,
    fill,
    snapshot: () =>
      Array.from(deposits, ([edge, pack]) => [edge, structuredClone(pack)]),
    restore(saved) {
      deposits.clear()
      for (const [edge, pack] of saved) deposits.set(edge, pack)
    },
    clear: () => deposits.clear(),
  }
}
