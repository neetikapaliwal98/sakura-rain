import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SakuraRain } from '../src/core'

// ---- test doubles ---------------------------------------------------------

type Ctx = Record<string, ReturnType<typeof vi.fn>>
let ctx: Ctx
let frames: Array<(t: number) => void>
let reduced = false
let motionListeners: Array<() => void>

function makeCtx(): Ctx {
  const target: Record<string, unknown> = {
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  }
  return new Proxy(target, {
    get(t, prop: string) {
      if (!(prop in t)) t[prop] = vi.fn()
      return t[prop]
    },
  }) as unknown as Ctx
}

/** run the next queued animation frame, `ms` after the previous one */
function runFrame(ms = 16) {
  const cb = frames.shift()
  if (!cb) throw new Error('no frame queued')
  cb(performance.now() + ms)
}

beforeEach(() => {
  frames = []
  reduced = false
  motionListeners = []
  ctx = makeCtx()

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => ctx as unknown as CanvasRenderingContext2D,
  )
  vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => {
    frames.push(cb)
    return frames.length
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = []
  })
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return reduced
    },
    addEventListener: (_: string, fn: () => void) => motionListeners.push(fn),
    removeEventListener: (_: string, fn: () => void) => {
      motionListeners = motionListeners.filter((f) => f !== fn)
    },
  }))
})

afterEach(() => {
  vi.unstubAllGlobals() // first, so `document` is back before we touch it
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

// ---- tests ----------------------------------------------------------------

describe('SakuraRain', () => {
  it('adds a click-through, hidden-from-screen-readers canvas and starts', () => {
    const rain = new SakuraRain({ count: 10 })
    const canvas = document.querySelector('canvas[data-sakura-rain]') as HTMLCanvasElement
    expect(canvas).toBeTruthy()
    expect(canvas.style.pointerEvents).toBe('none')
    expect(canvas.style.position).toBe('fixed')
    expect(canvas.getAttribute('aria-hidden')).toBe('true')
    expect(rain.isRunning).toBe(true)
    expect(rain.petalCount).toBe(10)
    rain.destroy()
  })

  it('draws petals on every frame', () => {
    const rain = new SakuraRain({ count: 12 })
    runFrame()
    expect(ctx.clearRect).toHaveBeenCalled()
    expect(ctx.drawImage).toHaveBeenCalledTimes(12)
    runFrame()
    expect(ctx.drawImage).toHaveBeenCalledTimes(24)
    rain.destroy()
  })

  it('stop() hides it and start() brings it back', () => {
    const rain = new SakuraRain({ count: 5 })
    rain.stop()
    expect(rain.isRunning).toBe(false)
    expect(frames.length).toBe(0)
    rain.start()
    expect(rain.isRunning).toBe(true)
    expect(frames.length).toBe(1)
    rain.destroy()
  })

  it('autoStart: false waits for start()', () => {
    const rain = new SakuraRain({ autoStart: false })
    expect(rain.isRunning).toBe(false)
    rain.start()
    expect(rain.isRunning).toBe(true)
    rain.destroy()
  })

  it('destroy() removes the canvas and is safe to call twice', () => {
    const rain = new SakuraRain()
    rain.destroy()
    expect(document.querySelector('canvas[data-sakura-rain]')).toBeNull()
    expect(() => rain.destroy()).not.toThrow()
    expect(rain.isRunning).toBe(false)
  })

  it('stays off when the user prefers reduced motion', () => {
    reduced = true
    const rain = new SakuraRain()
    expect(rain.isRunning).toBe(false)
    rain.start()
    expect(rain.isRunning).toBe(false)
    rain.destroy()
  })

  it('can ignore reduced motion when told to', () => {
    reduced = true
    const rain = new SakuraRain({ respectReducedMotion: false })
    expect(rain.isRunning).toBe(true)
    rain.destroy()
  })

  it('reacts live when the reduced-motion setting changes', () => {
    const rain = new SakuraRain()
    expect(rain.isRunning).toBe(true)
    reduced = true
    motionListeners.forEach((fn) => fn())
    expect(rain.isRunning).toBe(false)
    reduced = false
    motionListeners.forEach((fn) => fn())
    expect(rain.isRunning).toBe(true)
    rain.destroy()
  })

  it('does not restart after the motion setting clears if you called stop()', () => {
    const rain = new SakuraRain()
    rain.stop()
    motionListeners.forEach((fn) => fn())
    expect(rain.isRunning).toBe(false)
    rain.destroy()
  })

  it('update() changes the number of petals', () => {
    const rain = new SakuraRain({ count: 20 })
    rain.update({ count: 35 })
    expect(rain.petalCount).toBe(35)
    rain.update({ count: 5 })
    expect(rain.petalCount).toBe(5)
    rain.update({ count: 0 })
    expect(rain.petalCount).toBe(0)
    rain.destroy()
  })

  it('update() keeps earlier settings it was not asked to change', () => {
    const rain = new SakuraRain({ count: 20, speed: 2 })
    rain.update({ wind: 0.9 })
    expect(rain.petalCount).toBe(20)
    rain.destroy()
  })

  it('sanitises silly input instead of crashing', () => {
    const rain = new SakuraRain({
      count: Number.NaN,
      speed: -4,
      size: [30, 5],
      opacity: [-1, 7],
    })
    expect(rain.petalCount).toBe(80) // NaN falls back to the default
    expect(() => runFrame()).not.toThrow()
    rain.destroy()
  })

  it('rains inside a custom container and restores its position', () => {
    const box = document.createElement('div')
    document.body.appendChild(box)
    const rain = new SakuraRain({ container: box })
    const canvas = box.querySelector('canvas') as HTMLCanvasElement
    expect(canvas.style.position).toBe('absolute')
    expect(box.style.position).toBe('relative')
    rain.destroy()
    expect(box.querySelector('canvas')).toBeNull()
    expect(box.style.position).toBe('')
  })

  it('draws nothing while custom images are still loading', () => {
    const rain = new SakuraRain({ count: 8, images: ['/not-loaded.png'] })
    runFrame()
    expect(ctx.drawImage).not.toHaveBeenCalled()
    rain.destroy()
  })

  it('pointer movement stirs the wind and listeners are cleaned up', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const rain = new SakuraRain()
    expect(add.mock.calls.some(([type]) => type === 'pointermove')).toBe(true)
    rain.destroy()
    expect(remove.mock.calls.some(([type]) => type === 'pointermove')).toBe(true)
    expect(remove.mock.calls.some(([type]) => type === 'resize')).toBe(true)
  })

  it('interactive: false never listens to the pointer', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const rain = new SakuraRain({ interactive: false })
    expect(add.mock.calls.some(([type]) => type === 'pointermove')).toBe(false)
    rain.destroy()
  })
})

describe('SakuraRain on the server', () => {
  it('does nothing and does not throw when there is no DOM', () => {
    vi.stubGlobal('window', undefined)
    vi.stubGlobal('document', undefined)
    let rain: SakuraRain | undefined
    expect(() => {
      rain = new SakuraRain({ count: 10 })
      rain.start()
      rain.update({ count: 20 })
      rain.stop()
      rain.destroy()
    }).not.toThrow()
    expect(rain?.isRunning).toBe(false)
  })
})
