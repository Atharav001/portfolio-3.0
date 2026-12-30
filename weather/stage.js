import { surfaces } from './surfaces.js'
import './stage.css'
// Each collision cell represents two CSS pixels. Sample DOM geometry only
// when it moves, independently of the display's device pixel ratio.
export function stage(name, create) {
  const rain = name === 'rain'
  const hero = document.getElementById('home')
  if (!hero) {
    requestAnimationFrame(() => stage(name, create))
    return
  }
  // The browser clips both the drops and the controls at the hero boundary,
  // even during a fast scroll between animation frames.
  const host = rain ? document.createElement('div') : document.body
  if (rain) {
    host.className = 'rain-stage'
    hero.append(host)
  }
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:9998'
  if (rain) canvas.style.position = 'absolute'
  host.append(canvas)
  const ctx = canvas.getContext('2d')
  // A separate plane below the fixed header gives distant snow real occlusion.
  const back = name === 'snow' ? canvas.cloneNode() : null
  if (back) {
    back.style.zIndex = '5'
    // Snowroll looks for a full-height canvas inside main and inserts the
    // floor as its sibling. Keep both in one fixed, non-interactive plane.
    const plane = document.createElement('div')
    plane.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5'
    plane.append(back)
    hero.closest('main').prepend(plane)
  }
  const far = back?.getContext('2d')
  const mask = document.createElement('canvas')
  const ink = mask.getContext('2d', { willReadFrequently: true })
  const pointer = { x: -999, y: -999, down: false }
  const state = { ctx, far, pointer, hit, top: 0, left: 0 }
  state.surfaces = surfaces(hero, state)
  const effect = create(state)
  let pixels,
    frame,
    last,
    measured,
    dirty = true
  function hit(x, y) {
    if (!pixels || x < 0 || y < 0 || x >= state.w || y >= state.h) return false
    return (
      pixels[4 * (Math.floor(y / 2) * mask.width + Math.floor(x / 2)) + 3] > 55
    )
  }

  function visible(el) {
    const b = el.getBoundingClientRect()
    return (
      b.width &&
      b.bottom > 0 &&
      b.top < state.h &&
      el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
    )
  }

  function measure() {
    ink.clearRect(0, 0, state.w, state.h)
    for (const el of hero.querySelectorAll(
      '.btn,button,.glass,.chat-card,[role="dialog"],input,textarea,.project-visual',
    )) {
      if (!visible(el) || el.closest('.sculpture')) continue
      const { left, top, width, height } = el.getBoundingClientRect()
      const x = left - state.left,
        y = top - state.top
      const css = getComputedStyle(el)
      const radius = Math.min(
        parseFloat(css.borderTopLeftRadius) || 0,
        height / 2,
        width / 2,
      )
      ink.beginPath()
      ink.roundRect(x, y, width, height, radius)
      ink.fill()
      if (height > 70) {
        ink.clearRect(x, y + 4, width, height)
      }
    }
    // Range preserves the browser's wrapping, kerning and span positions.
    const range = document.createRange()
    for (const el of hero.querySelectorAll(
      'h1,h2,h3,.hero-intro p,.hero-meta,.site-nav-link,.site-brand,.section-head p',
    )) {
      if (!visible(el) || el.closest('.sculpture')) continue
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let node; (node = walker.nextNode()); ) {
        const css = getComputedStyle(node.parentElement)
        ink.font = [
          css.fontStyle,
          css.fontWeight,
          css.fontSize,
          css.fontFamily,
        ].join(' ')
        const m = ink.measureText('Mg')
        let offset = 0
        for (let char of node.data) {
          range.setStart(node, offset)
          offset += char.length
          if (!char.trim()) continue
          range.setEnd(node, offset)
          const b = range.getBoundingClientRect()
          if (css.textTransform === 'uppercase') char = char.toUpperCase()
          ink.fillText(
            char,
            b.x - state.left,
            b.y -
              state.top +
              (b.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) /
                2,
          )
        }
      }
    }
    pixels = ink.getImageData(0, 0, mask.width, mask.height).data
    dirty = false
  }

  function resize() {
    const w = rain ? host.clientWidth : document.documentElement.clientWidth
    const h = rain ? host.clientHeight : innerHeight
    const scale = Math.min(devicePixelRatio, 2)
    Object.assign(state, { w, h })
    canvas.width = w * scale
    canvas.height = h * scale
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    ctx.scale(scale, scale)
    if (back) {
      back.width = canvas.width
      back.height = canvas.height
      back.style.width = canvas.style.width
      back.style.height = canvas.style.height
      far.scale(scale, scale)
      effect.resize()
      dirty = false
      return
    }
    mask.width = Math.ceil(w / 2)
    mask.height = Math.ceil(h / 2)
    ink.scale(0.5, 0.5)
    dirty = true
    measured = 0
    effect.resize()
  }

  function move(e) {
    if (!enabled || !inView || !e.isPrimary) return
    pointer.x = e.clientX - state.left
    pointer.y = e.clientY - state.top
    effect.move?.(e)
  }
  function release() {
    pointer.down = false
    effect.release?.()
  }
  function leave() {
    release()
    pointer.x = pointer.y = -999
  }
  addEventListener('pointermove', move)
  addEventListener('pointerdown', (e) => {
    if (
      !enabled ||
      !inView ||
      !e.isPrimary ||
      e.button ||
      e.target.closest('button:not(.sculpture button),a,input,textarea')
    )
      return
    pointer.down = true
    move(e)
  })
  addEventListener('pointerup', (e) =>
    e.pointerType === 'touch' ? leave() : release(),
  )
  addEventListener('pointercancel', leave)
  document.documentElement.addEventListener('pointerleave', leave)
  addEventListener('blur', leave)
  if (rain) new ResizeObserver(resize).observe(host)
  else addEventListener('resize', resize)
  addEventListener(
    'scroll',
    () => {
      if (!dirty) effect.scroll?.()
      dirty = true
    },
    { passive: true },
  )

  function tick(time) {
    frame = requestAnimationFrame(tick)
    if (rain) {
      const bounds = host.getBoundingClientRect()
      pointer.x += state.left - bounds.left
      pointer.y += state.top - bounds.top
      state.left = bounds.left
      state.top = bounds.top
    }
    if (
      !far &&
      ((dirty && (!measured || time - measured > 45)) || time - measured > 750)
    ) {
      measure()
      measured = time
    }
    dirty = false
    ctx.clearRect(0, 0, state.w, state.h)
    far?.clearRect(0, 0, state.w, state.h)
    state.surfaces.update()
    effect.draw(Math.min(0.05, (time - last) / 1000), time)
    last = time
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let enabled = !reduced.matches
  const toggle = document.createElement('button')
  toggle.style.cssText =
    'position:fixed;left:14px;bottom:14px;z-index:9999;border:1px solid #ffffff40;border-radius:24px;background:#12131ce6;color:white;font:12px system-ui;padding:7px 13px;cursor:pointer'
  toggle.className = 'weather-toggle'
  toggle.dataset.effect = name
  if (rain) toggle.style.position = 'absolute'
  host.append(toggle)
  let inView = rain || document.documentElement.hasAttribute('data-snow')
  if (!rain) window.addEventListener('portfolio-snow', () => {
    inView = document.documentElement.hasAttribute('data-snow')
    sync()
  })
  function sync() {
    toggle.textContent = (enabled ? 'Pause ' : 'Start ') + name
    toggle.setAttribute('aria-label', toggle.textContent)
    toggle.dataset.playing = String(enabled)
    cancelAnimationFrame(frame)
    if (enabled && inView && !document.hidden) {
      effect.resume?.()
      last = performance.now()
      dirty = true
      frame = requestAnimationFrame(tick)
    } else if (!enabled || !inView) {
      release()
      effect.pause?.()
      ctx.clearRect(0, 0, state.w, state.h)
      far?.clearRect(0, 0, state.w, state.h)
    }
  }
  toggle.onclick = () => {
    enabled = !enabled
    sync()
  }
  reduced.onchange = () => {
    enabled = !reduced.matches
    sync()
  }
  document.addEventListener('visibilitychange', sync)
  if (rain) {
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.intersectionRatio > 0
        sync()
      },
      { threshold: 0.001 },
    ).observe(host)
  }
  resize()
  sync()
}
