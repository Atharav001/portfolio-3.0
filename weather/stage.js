// Each collision cell represents two CSS pixels. Sample DOM geometry only
// when it moves, independently of the display's device pixel ratio.
export function stage(name, create) {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:9998'
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')
  const mask = document.createElement('canvas')
  const ink = mask.getContext('2d', { willReadFrequently: true })
  const pointer = { x: -999, y: -999, down: false }
  const state = { ctx, pointer, hit }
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
    for (const el of document.querySelectorAll(
      '.btn,button,.glass,.chat-card,[role="dialog"],input,textarea,.project-visual',
    )) {
      if (!visible(el) || el.closest('.sculpture')) continue
      const { x, y, width, height } = el.getBoundingClientRect()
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
    for (const el of document.querySelectorAll(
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
            b.x,
            b.y +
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
    const w = document.documentElement.clientWidth,
      h = innerHeight
    const scale = Math.min(devicePixelRatio, 2)
    Object.assign(state, { w, h })
    canvas.width = w * scale
    canvas.height = h * scale
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    ctx.scale(scale, scale)
    mask.width = Math.ceil(w / 2)
    mask.height = Math.ceil(h / 2)
    ink.scale(0.5, 0.5)
    dirty = true
    measured = 0
    effect.resize()
  }

  function move(e) {
    if (!enabled || !e.isPrimary) return
    pointer.x = e.clientX
    pointer.y = e.clientY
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
  addEventListener('resize', resize)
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
    if (
      (dirty && (!measured || time - measured > 45)) ||
      time - measured > 750
    ) {
      measure()
      measured = time
    }
    ctx.clearRect(0, 0, state.w, state.h)
    effect.draw(Math.min(0.05, (time - last) / 1000), time)
    last = time
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let enabled = !reduced.matches
  const toggle = document.createElement('button')
  toggle.style.cssText =
    'position:fixed;left:14px;bottom:14px;z-index:9999;border:1px solid #ffffff40;border-radius:24px;background:#12131ce6;color:white;font:12px system-ui;padding:7px 13px;cursor:pointer'
  document.body.append(toggle)
  function sync() {
    toggle.textContent = (enabled ? 'Pause ' : 'Start ') + name
    cancelAnimationFrame(frame)
    if (enabled && !document.hidden) {
      last = performance.now()
      dirty = true
      frame = requestAnimationFrame(tick)
    } else if (!enabled) ctx.clearRect(0, 0, state.w, state.h)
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
  resize()
  sync()
}
