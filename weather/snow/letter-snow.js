import { settle, paintDrift } from './drift.js'
import { tuning, buildup } from './snowroll/settings.js'
// Read the upper silhouette of the actual name at one sample per CSS pixel.
// The accumulated layer belongs to the heading, so it scrolls under the header.
export function letterSnow() {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText =
    'position:absolute;inset:0 auto auto 0;pointer-events:none'
  const c = canvas.getContext('2d', { willReadFrequently: true })
  let heading,
    roof,
    pack,
    capacity,
    x,
    y,
    width,
    height,
    dirty = true,
    changed = false
  document.fonts.addEventListener('loadingdone', () => {
    dirty = true
  })
  const observer = new ResizeObserver(() => {
    dirty = true
  })
  function measure() {
    const style = getComputedStyle(heading)
    const rect = heading.getBoundingClientRect()
    width = Math.ceil(rect.width)
    height = Math.ceil(rect.height)
    canvas.width = width
    canvas.height = height
    c.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    c.letterSpacing = style.letterSpacing
    c.wordSpacing = style.wordSpacing
    const m = c.measureText('Mg')
    const range = document.createRange()
    range.selectNodeContents(heading.firstChild)
    const box = range.getBoundingClientRect()
    c.fillText(
      heading.firstChild.data,
      box.left - rect.left,
      box.top -
        rect.top +
        (box.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2,
    )
    const data = c.getImageData(0, 0, width, height).data
    roof = new Float32Array(width).fill(Infinity)
    pack = new Float32Array(width)
    capacity = new Float32Array(width)
    for (let i = 0; i < width; i++) {
      for (let j = 0; j < height; j++) {
        if (data[(j * width + i) * 4 + 3] > 110) {
          roof[i] = j
          break
        }
      }
    }
    for (let i = 1; i < width - 1; i++) {
      const slope = Math.abs(roof[i + 1] - roof[i - 1]) / 2
      if (Number.isFinite(roof[i]) && slope <= 1.5)
        capacity[i] =
          (Math.min(11, height * 0.09) *
            (0.84 + 0.15 * Math.sin(i * 0.21) + 0.06 * Math.sin(i * 0.47))) /
          (1 + slope)
    }
    canvas.width = width * 2
    canvas.height = (height + 100) * 2
    canvas.style.width = width + 'px'
    canvas.style.height = height + 100 + 'px'
    canvas.style.top = '-100px'
    c.scale(2, 2)
    changed = dirty = false
  }
  const ledge = {
    key: 'name',
    get width() {
      return width || 0
    },
    get x() {
      return x
    },
    get y() {
      return y
    },
    edge(i) {
      return (roof?.[i] ?? Infinity) - (pack?.[i] || 0)
    },
  }
  function locate() {
    if (!heading) {
      heading = document.querySelector('#home.is-ready h1')
      if (!heading) return
      heading.style.position = 'relative'
      heading.append(canvas)
      observer.observe(heading)
    }
    if (dirty) measure()
    const rect = heading.getBoundingClientRect()
    x = rect.left
    y = rect.top
    headerBottom =
      document.querySelector('.site-header')?.getBoundingClientRect().bottom ||
      0
  }
  function cap(i) {
    return Math.min(
      (capacity[i] * tuning.height) / 100,
      Math.max(0, y + roof[i] - headerBottom),
    )
  }
  let headerBottom = 0
  function limit() {
    if (!pack) return
    for (let i = 0; i < width; i++) pack[i] = Math.min(pack[i], cap(i))
    changed = true
  }
  function land(f, oldY) {
    if (
      !roof ||
      f.level === 3 ||
      f.vy <= 0 ||
      f.y < y - 100 ||
      oldY > y + height
    )
      return false
    const k = Math.floor(f.x - x)
    if (!Number.isFinite(roof[k])) return false
    const surface = y + roof[k] - pack[k]
    if (oldY > surface + 1 || f.y < surface) return false
    // Spill off steep shoulders and saturated ridges.
    if (!capacity[k] || pack[k] >= cap(k)) {
      f.vx += (roof[k + 1] > roof[k - 1] ? 1 : -1) * 46
      f.y = surface + 1.2
      return false
    }
    for (let i = Math.max(0, k - 4); i <= Math.min(width - 1, k + 4); i++) {
      if (Math.abs(roof[i] - roof[k]) > 3) continue
      pack[i] = Math.min(
        cap(i),
        pack[i] +
          (f.mass ??
            (buildup() / (tuning.flakes / 100 || 1)) *
              (0.66 + 0.26 * f.level)) *
            (1 - Math.abs(i - k) / 5),
      )
    }
    changed = true
    return true
  }
  // Sweep along the stroke so even a fast pass clears the whole trail.
  function brush(a, b, emit) {
    if (
      !pack ||
      Math.max(a.y, b.y) < y - 24 ||
      Math.min(a.y, b.y) > y + height + 24
    )
      return
    const dx = b.x - a.x,
      dy = b.y - a.y
    const reach = 24
    for (
      let i = Math.max(0, Math.floor(Math.min(a.x, b.x) - x - reach));
      i < Math.min(width, Math.max(a.x, b.x) - x + reach);
      i++
    ) {
      if (!pack[i]) continue
      const px = x + i,
        py = y + roof[i] - pack[i]
      const t = Math.max(
        0,
        Math.min(
          1,
          ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1),
        ),
      )
      const distance = Math.hypot(px - a.x - t * dx, py - a.y - t * dy)
      if (distance >= reach) continue
      const removed = pack[i] * Math.min(1, 2 * (1 - distance / reach))
      pack[i] -= removed
      if (Math.random() < removed * 0.14) emit(px, py, removed)
      changed = true
    }
  }
  let settling = false,
    lastTheme
  function paint(dt = 0) {
    if (!pack) return
    const theme = document.documentElement.dataset.theme
    if (!changed && !settling && theme === lastTheme) return
    lastTheme = theme
    settling = settle(roof, pack, dt)
    changed = false
    c.clearRect(0, 0, width, height + 100)
    paintDrift(c, roof, pack, 0, 100, theme === 'light')
  }
  return {
    limit,
    snapshot: () => pack?.slice(),
    restore(value) {
      if (value && value.length === pack?.length) {
        pack = value
        changed = true
      }
    },
    fill() {
      if (pack) {
        for (let i = 0; i < width; i++) pack[i] = cap(i)
        changed = true
      }
    },
    locate,
    ledge,
    brush,
    land,
    paint,
    clear() {
      if (pack) {
        pack.fill(0)
        changed = true
        paint()
      }
    },
  }
}
