import { useEffect, useRef } from 'react'
import { SakuraRain as Engine } from './core'
import type { SakuraRainOptions } from './types'

export type SakuraRainProps = SakuraRainOptions

/** A string that only changes when an option that matters changes. */
function optionsKey(o: SakuraRainOptions): string {
  return JSON.stringify([
    o.count,
    o.speed,
    o.wind,
    o.size,
    o.colors,
    o.opacity,
    o.zIndex,
    o.interactive,
    o.respectReducedMotion,
    o.images?.map((i) => (typeof i === 'string' ? i : i.src)),
  ])
}

/**
 * Hook version of `<SakuraRain />`.
 *
 * ```jsx
 * useSakuraRain({ count: 80 })
 * ```
 */
export function useSakuraRain(options: SakuraRainOptions = {}): void {
  const latest = useRef(options)
  latest.current = options
  const instance = useRef<Engine | null>(null)
  const { container } = options

  // create once (and again only if the container element changes)
  useEffect(() => {
    const rain = new Engine(latest.current)
    instance.current = rain
    return () => {
      rain.destroy()
      instance.current = null
    }
  }, [container])

  // push option changes into the running instance
  const key = optionsKey(options)
  useEffect(() => {
    instance.current?.update(latest.current)
  }, [key])
}

/**
 * Drop it anywhere in your app. It renders nothing itself — it just owns a
 * click-through canvas that covers the page (or the `container` you pass).
 *
 * ```jsx
 * <SakuraRain count={80} wind={0.4} />
 * ```
 */
export function SakuraRain(props: SakuraRainProps): null {
  useSakuraRain(props)
  return null
}

export type { SakuraRainOptions }
