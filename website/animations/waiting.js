import track from './moon.wav?url'

export function waitingMusic() {
  const audio = document.createElement('audio')
  audio.preload = 'auto'
  audio.loop = true
  audio.setAttribute('playsinline', '')
  audio.src = track
  document.body.append(audio)
  let stopped = false
  const events = ['touchend', 'pointerup', 'click', 'keydown']
  function play() {
    if (stopped || document.hidden) return
    // Keep play() synchronous with the gesture, even after a rejected autoplay.
    audio.play()?.catch(() => {})
  }
  function pause() {
    audio.pause()
  }
  function visibility() {
    document.hidden ? pause() : play()
  }
  for (const event of events) window.addEventListener(event, play, true)
  window.addEventListener('pageshow', play)
  window.addEventListener('pagehide', pause)
  document.addEventListener('visibilitychange', visibility)
  play()
  return () => {
    stopped = true
    for (const event of events) window.removeEventListener(event, play, true)
    window.removeEventListener('pageshow', play)
    window.removeEventListener('pagehide', pause)
    document.removeEventListener('visibilitychange', visibility)
    const start = performance.now()
    function fade() {
      const volume = Math.max(0, 1 - (performance.now() - start) / 250)
      if (volume > 0) {
        try {
          audio.volume = volume
        } catch {}
        if (audio.volume < 1 && !document.hidden) {
          requestAnimationFrame(fade)
          return
        }
      }
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audio.remove()
    }
    fade()
  }
}
