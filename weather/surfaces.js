// A projected chain of overlapping spheres approximates the swept tube.
// Retain every exposed interval in each column, including inside the loops.
export function surfaces(hero, state) {
  const canvas = hero.querySelector('.sculpture canvas')
  let pose,
    pixels,
    size = 0,
    left = 0,
    top = 0,
    visible = false
  const controls = new Map()
  const tube = {
    key: 'tube',
    x: 0,
    y: 0,
    get width() {
      return size
    },
    edge: tubeEdge,
  }
  const ledges = []
  if (canvas) canvas.dataset.weather = ''

  function project() {
    const {
      clock,
      mix,
      scaleX,
      scaleY,
      focusX,
      focusY,
      sweepX,
      sweepY,
      attraction,
      spin,
      tilt,
      roll,
    } = pose
    const { sin, cos, exp, sqrt } = Math
    const rotation = roll + 0.48 + 0.13 * sin(clock * 0.43)
    const ca = cos(rotation),
      sa = sin(rotation),
      cb = cos(tilt),
      sb = sin(tilt),
      cc = cos(spin),
      sc = sin(spin)
    const sweep = Math.max(0.001, Math.hypot(sweepX, sweepY))
    const half = size / 2,
      unit = (canvas.clientWidth * scaleX) / 2
    pixels.fill(0)
    for (let i = 0; i < 144; i++) {
      const t = (i * Math.PI) / 72
      const petal = 0.62 + 0.22 * cos(5 * t)
      const x =
        mix[0] * (0.59 * cos(2 * t) + 0.32 * cos(t)) +
        mix[1] * petal * cos(t) +
        mix[2] * 0.84 * sin(t)
      const y =
        mix[0] * (0.59 * sin(2 * t) - 0.32 * sin(t)) -
        mix[1] * petal * sin(t) +
        mix[2] * 0.49 * sin(2 * t)
      const z =
        mix[0] * 0.32 * sin(3 * t) +
        mix[1] * 0.35 * sin(5 * t) +
        mix[2] * 0.42 * cos(t)
      const u = ca * x - sa * y,
        v = sa * x + ca * y,
        w = sb * v + cb * z
      const cx = cc * u - sc * w,
        cy = cb * v - sb * z,
        cz = sc * u + cc * w
      const radius = (0.2 + 0.018 * cos(6 * t - clock)) * (1 + 0.32 * mix[2])
      // Deform the projected rim, not just its centre, under the pointer.
      const depth = 1 - 0.09 * cz
      const r = (unit * radius) / depth
      const mid = half + (unit * cx) / depth
      for (let col = Math.ceil(mid - r); col <= mid + r; col++) {
        const dy = sqrt(Math.max(0, r * r - (col - mid) ** 2))
        let px = col,
          py = half - (unit * cy) / depth
        if (attraction > 0.001 || sweep > 0.001) {
          const dx = focusX / scaleX - (col - half) / unit,
            delta = focusY / scaleY - cy / depth
          const along = (dx * sweepX + delta * sweepY) / sweep
          const d2 = dx * dx + delta * delta
          const wake = exp(
            -3.4 * along * along - 23 * Math.max(0, d2 - along * along),
          )
          const pull = 0.51 * attraction * exp(-9 * d2)
          px += (unit * (sweepX * wake + dx * pull)) / depth
          py -= (unit * (sweepY * wake + delta * pull)) / depth
        }
        // Column-major storage makes a vertical segment one contiguous fill.
        const ix = Math.round(px)
        if (ix < 1 || ix >= size) continue
        const a = Math.max(0, Math.round(py - dy)),
          b = Math.min(size, Math.ceil(py + dy))
        if (a >= b) continue
        pixels.fill(1, ix * size + a, ix * size + b)
        if (sweep > 0.001)
          pixels.fill(1, (ix - 1) * size + a, (ix - 1) * size + b)
      }
    }
  }
  function tubeEdge(i, y, range) {
    if (i < 0 || i >= size || y < -range || y > size + range) return Infinity
    const start = i * size
    const limit = Math.min(size - 1, Math.ceil(y + range))
    for (let j = Math.max(0, Math.floor(y - range)); j <= limit; j++) {
      if (pixels[start + j] && (!j || !pixels[start + j - 1])) return j
    }
    return Infinity
  }
  function rounded(i) {
    if (i < 0 || i >= this.width) return Infinity
    const d = Math.max(0, this.radius - Math.min(i, this.width - 1 - i))
    return (
      this.radius - Math.sqrt(Math.max(0, this.radius * this.radius - d * d))
    )
  }
  function update() {
    ledges.length = 0
    pose = canvas?.weatherPose
    const rect = canvas?.getBoundingClientRect()
    visible =
      rect && pose?.progress > 0.96 && rect.bottom > 0 && rect.top < state.h
    if (visible) {
      const span = Math.ceil(
        Math.min(rect.width * 0.72, rect.height * 0.755) * 1.65,
      )
      if (span !== size) {
        size = span
        pixels = new Uint8Array(size * size)
      }
      left = rect.left + (rect.width - size) / 2 - state.left
      top = rect.top + (rect.height - size) / 2 - state.top
      tube.x = left
      tube.y = top
      project()
      ledges.push(tube)
    }
    for (const el of document.querySelectorAll(
      state.far
        ? 'main .btn, main .project, main .build, .weather-toggle, .chat-launcher'
        : '#home .hero-actions .btn, .weather-toggle, .chat-launcher',
    )) {
      const r = el.getBoundingClientRect()
      if (
        !r.width ||
        r.top < 0 ||
        r.top >= state.h ||
        el.closest('header,nav') ||
        !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      )
        continue
      if (!controls.has(el))
        controls.set(el, {
          key: el,
          edge: rounded,
          radius: Math.min(
            parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
            r.height / 2,
          ),
        })
      const edge = controls.get(el)
      Object.assign(edge, {
        x: r.left - state.left,
        y: r.top - state.top,
        width: Math.ceil(r.width),
      })
      ledges.push(edge)
    }
  }
  function hit(x, y) {
    const i = Math.floor(x - left),
      j = Math.floor(y - top)
    return (
      visible &&
      i >= 0 &&
      j >= 0 &&
      i < size &&
      j < size &&
      pixels[i * size + j] === 1
    )
  }
  return { update, hit, ledges }
}
