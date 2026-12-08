import { StrictMode, act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SakuraRain, useSakuraRain } from '../src/react'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root

const canvases = () => document.querySelectorAll('canvas[data-sakura-rain]')

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      new Proxy(
        {},
        {
          get: (_t, prop) =>
            prop === 'createLinearGradient' || prop === 'createRadialGradient'
              ? () => ({ addColorStop() {} })
              : () => {},
        },
      ) as unknown as CanvasRenderingContext2D,
  )
  vi.stubGlobal('requestAnimationFrame', () => 1)
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }))
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('<SakuraRain />', () => {
  it('mounts one canvas and removes it on unmount', () => {
    act(() => root.render(<SakuraRain count={10} />))
    expect(canvases().length).toBe(1)
    act(() => root.render(null))
    expect(canvases().length).toBe(0)
  })

  it('renders no DOM of its own', () => {
    act(() => root.render(<SakuraRain />))
    expect(host.innerHTML).toBe('')
  })

  it('creates exactly one canvas in StrictMode (double effects)', () => {
    act(() =>
      root.render(
        <StrictMode>
          <SakuraRain count={10} />
        </StrictMode>,
      ),
    )
    expect(canvases().length).toBe(1)
  })

  it('keeps one canvas when props change', () => {
    act(() => root.render(<SakuraRain count={10} />))
    act(() => root.render(<SakuraRain count={40} wind={0.8} />))
    expect(canvases().length).toBe(1)
  })

  it('works through the hook too', () => {
    function Page() {
      useSakuraRain({ count: 5 })
      return <p>hello</p>
    }
    act(() => root.render(<Page />))
    expect(host.textContent).toBe('hello')
    expect(canvases().length).toBe(1)
  })
})
