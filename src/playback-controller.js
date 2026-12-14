export default function mountPlayback(root, { onClose, useHashOnStart = false } = {}) {
  const presentation = root.querySelector('[data-md-presentation]')
  const overview = root.querySelector('[data-md-overview]')
  const stage = root.querySelector('[data-md-stage]')
  const frames = Array.from(stage.querySelectorAll('[data-md-frame]'))
  const cards = Array.from(overview.querySelectorAll('[data-md-slide]'))
  const counter = root.querySelector('[data-md-counter]')
  const previous = root.querySelector('[data-md-action="previous"]')
  const next = root.querySelector('[data-md-action="next"]')
  const originalHash = useHashOnStart ? '' : location.hash
  const previousFocus = document.activeElement
  const previousOverflow = document.body.style.overflow
  const background = onClose ? Array.from(root.parentElement.children).filter((node) => node !== root && !node.inert) : []
  const interactive = 'a[href], button, input, textarea, select, summary, [contenteditable]:not([contenteditable="false"])'

  function readHash() {
    const value = /^#([1-9]\d*)$/.exec(location.hash)
    const index = value ? Number(value[1]) - 1 : -1
    return index < frames.length ? index : -1
  }

  function writeHash(hash) {
    if (location.hash === hash) return
    const address = new URL(location.href)
    address.hash = hash
    try {
      history.replaceState(history.state, '', address)
    } catch {
      location.hash = hash
    }
  }

  const linkedIndex = useHashOnStart ? readHash() : -1
  let current = linkedIndex >= 0 ? linkedIndex : Number(root.dataset.mdStart || 0)
  let showingOverview = false
  let wheelDistance = 0
  let lastWheelEvent = -Infinity
  let lastPageTurn = -Infinity
  let swipeStart = null
  let lastSwipe = -Infinity

  function showFrame(index) {
    if (!frames.length) return
    current = Math.max(0, Math.min(frames.length - 1, index))
    frames.forEach((frame, position) => { frame.hidden = position !== current })
    cards.forEach((card, position) => {
      if (position === current) card.setAttribute('aria-current', 'page')
      else card.removeAttribute('aria-current')
    })
    counter.textContent = `${current + 1} / ${frames.length}`
    previous.disabled = current === 0
    next.disabled = current === frames.length - 1
    if (document.activeElement?.disabled) root.focus({ preventScroll: true })
    if (!showingOverview) writeHash(`#${current + 1}`)
  }

  function setOverview(open, index = current) {
    showingOverview = open
    presentation.hidden = open
    overview.hidden = !open
    if (open) {
      writeHash(originalHash)
      const target = cards[current] || overview.querySelector('[data-md-action="close"]')
      target?.focus()
    } else {
      showFrame(index)
      root.focus({ preventScroll: true })
    }
  }

  function move(amount) {
    showFrame(current + amount)
  }

  function onClick(event) {
    const card = event.target.closest('[data-md-slide]')
    if (card) {
      setOverview(false, Number(card.dataset.mdSlide))
      return
    }

    switch (event.target.closest('[data-md-action]')?.dataset.mdAction) {
      case 'overview': setOverview(true); return
      case 'resume': setOverview(false); return
      case 'previous': move(-1); return
      case 'next': move(1); return
      case 'close': onClose?.(); return
      case 'print': window.print(); return
    }

    if (showingOverview || !stage.contains(event.target) || event.target.closest(interactive) || performance.now() - lastSwipe < 350) return
    const bounds = stage.getBoundingClientRect()
    const relativeY = event.clientY - bounds.top
    if (relativeY < bounds.height * 0.16) move(-1)
    else if (relativeY > bounds.height * 0.84) move(1)
  }

  function onKey(event) {
    if (event.defaultPrevented || event.isComposing) return
    if (event.key === 'Tab' && onClose) {
      const activeView = showingOverview ? overview : presentation
      const stops = Array.from(activeView.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]'))
        .filter((control) => !control.closest('[hidden], [inert]'))
      const first = stops[0]
      const last = stops.at(-1)
      const active = document.activeElement
      if (event.shiftKey && (active === first || !stops.includes(active))) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first?.focus()
      }
      return
    }
    if (event.ctrlKey || event.altKey || event.metaKey) return
    if (event.key === 'Escape') {
      event.preventDefault()
      if (showingOverview || !frames.length) onClose?.()
      else setOverview(true)
      return
    }
    if (event.key.toLowerCase() === 'p') {
      event.preventDefault()
      window.print()
      return
    }
    if (showingOverview || event.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return
    if (event.target.closest?.(interactive) && [' ', 'Enter'].includes(event.key)) return

    switch (event.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter': move(1); break
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': move(-1); break
      case 'Home': showFrame(0); break
      case 'End': showFrame(frames.length - 1); break
      default:
        if (!/^[1-9]$/.test(event.key) || Number(event.key) > frames.length) return
        showFrame(Number(event.key) - 1)
    }
    event.preventDefault()
  }

  function onWheel(event) {
    if (showingOverview || event.ctrlKey) return
    event.preventDefault()
    const now = performance.now()
    if (now - lastPageTurn < 420) return
    if (now - lastWheelEvent > 150) wheelDistance = 0
    lastWheelEvent = now
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1
    wheelDistance += delta * unit
    if (Math.abs(wheelDistance) < 18) return
    move(Math.sign(wheelDistance))
    lastPageTurn = now
    wheelDistance = 0
  }

  function onSwipeStart(event) {
    if (event.pointerType !== 'touch' || !event.isPrimary || event.target.closest(interactive)) return
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function onSwipeEnd(event) {
    if (event.pointerId !== swipeStart?.id) return
    const dx = event.clientX - swipeStart.x
    const dy = event.clientY - swipeStart.y
    swipeStart = null
    const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy
    if (Math.abs(delta) < 42) return
    lastSwipe = performance.now()
    move(-Math.sign(delta))
  }

  function onSwipeCancel() {
    swipeStart = null
  }

  function onHashChange() {
    if (showingOverview && location.hash === originalHash) return
    const index = readHash()
    if (index >= 0) setOverview(false, index)
  }

  root.addEventListener('click', onClick)
  root.addEventListener('wheel', onWheel, { passive: false })
  stage.addEventListener('pointerdown', onSwipeStart)
  stage.addEventListener('pointerup', onSwipeEnd)
  stage.addEventListener('pointercancel', onSwipeCancel)
  window.addEventListener('keydown', onKey)
  window.addEventListener('hashchange', onHashChange)
  document.body.style.overflow = 'hidden'
  background.forEach((node) => { node.inert = true })
  setOverview(false)

  return () => {
    root.removeEventListener('click', onClick)
    root.removeEventListener('wheel', onWheel)
    stage.removeEventListener('pointerdown', onSwipeStart)
    stage.removeEventListener('pointerup', onSwipeEnd)
    stage.removeEventListener('pointercancel', onSwipeCancel)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('hashchange', onHashChange)
    document.body.style.overflow = previousOverflow
    background.forEach((node) => { node.inert = false })
    writeHash(originalHash)
    previousFocus?.focus({ preventScroll: true })
  }
}
