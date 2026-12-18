'use client'
import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
export function HeroMedia() {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, set] = useState(false)
  const [ready, loaded] = useState(false)
  useEffect(() => {
    const v = video.current
    const source = process.env.NEXT_PUBLIC_HERO_WEBM
    const device = navigator as Navigator & {
      connection?: { saveData?: boolean }
      deviceMemory?: number
    }
    if (!v || !source || device.connection?.saveData || (device.deviceMemory ?? 8) < 4) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    function play() {
      if (!v || !source) return
      if (reduced.matches) {
        v.pause()
        return
      }
      v.src = source
      void v.play().catch(() => {})
    }
    reduced.addEventListener('change', play)
    const timer = setTimeout(play, 750)
    return () => {
      clearTimeout(timer)
      reduced.removeEventListener('change', play)
    }
  }, [])
  return (
    <>
      <div className="visual">
        <picture>
          <source
            type="image/avif"
            srcSet="/hero-800.avif 800w, /hero-1536.avif 1536w"
            sizes="(max-width: 760px) 100vw, 68vw"
          />
          <img
            src="/hero.webp"
            fetchPriority="high"
            width={1536}
            height={1024}
            alt="A listener wearing a black wireless earbud"
          />
        </picture>
        <video
          muted
          playsInline
          preload="none"
          ref={video}
          hidden={!ready}
          onPlaying={() => {
            loaded(true)
            set(false)
          }}
          onPause={() => set(true)}
          onError={() => loaded(false)}
        />
        <div className="pulse" aria-hidden="true" />
      </div>
      {ready && (
        <button
          className="pause"
          aria-label={paused ? 'Play' : 'Pause'}
          onClick={() => (paused ? video.current?.play() : video.current?.pause())}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      )}
    </>
  )
}
