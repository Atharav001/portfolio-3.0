// Keep the portfolio's heading metrics, punctuation and accessible name.
export function sign() {
  const heading = document.querySelector('#home h1')
  if (!heading) {
    requestAnimationFrame(sign)
    return
  }
  const name = heading.firstChild
  if (name.nodeType !== Node.TEXT_NODE) return
  const text = name.data
  heading.setAttribute('aria-label', heading.textContent)
  const letters = Array.from(text, (ch, i) => {
    const letter = document.createElement('b')
    letter.textContent = ch
    letter.setAttribute('aria-hidden', 'true')
    letter.className = i < text.indexOf(' ') ? 'rose' : 'ice'
    letter.style.setProperty('--boot', i * 42 + 'ms')
    letter.style.setProperty('--delay', -(i * 2.31) + 's')
    return letter
  })
  name.replaceWith(...letters)
}
