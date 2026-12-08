import { describe, expect, it } from 'vitest'
import { createPetal, stepPetal, type PetalConfig } from '../src/petal'

// small deterministic random number generator so tests never flake
function seeded(seed = 1) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const cfg: PetalConfig = { speed: 1, size: [8, 18], opacity: [0.5, 1] }
const W = 800
const H = 600

describe('createPetal', () => {
  it('respects size and opacity ranges', () => {
    const rng = seeded(7)
    for (let i = 0; i < 300; i++) {
      const p = createPetal(rng, W, H, cfg, true)
      expect(p.size).toBeGreaterThanOrEqual(cfg.size[0] * 0.6 - 1e-9)
      expect(p.size).toBeLessThanOrEqual(cfg.size[1] + 1e-9)
      expect(p.alpha).toBeGreaterThanOrEqual(cfg.opacity[0] - 1e-9)
      expect(p.alpha).toBeLessThanOrEqual(cfg.opacity[1] + 1e-9)
    }
  })

  it('scatters on screen at start, but queues above the top when respawning', () => {
    const rng = seeded(3)
    for (let i = 0; i < 100; i++) {
      const start = createPetal(rng, W, H, cfg, true)
      expect(start.y).toBeGreaterThanOrEqual(0)
      expect(start.y).toBeLessThanOrEqual(H)
      const respawn = createPetal(rng, W, H, cfg, false)
      expect(respawn.y).toBeLessThan(0)
    }
  })
})

describe('stepPetal', () => {
  it('falls downwards', () => {
    const rng = seeded(5)
    const p = createPetal(rng, W, H, cfg, true)
    const y0 = p.y
    stepPetal(p, 0.016, 0, W, H, cfg, rng)
    expect(p.y).toBeGreaterThan(y0)
  })

  it('does not move when speed is 0', () => {
    const rng = seeded(5)
    const frozen = { ...cfg, speed: 0 }
    const p = createPetal(rng, W, H, frozen, true)
    const before = { x: p.x, y: p.y, rot: p.rot }
    stepPetal(p, 0.05, 1, W, H, frozen, rng)
    expect({ x: p.x, y: p.y, rot: p.rot }).toEqual(before)
  })

  it('is pushed by the wind', () => {
    const drift = (wind: number) => {
      const rng = seeded(11)
      const p = createPetal(rng, W, H, cfg, true)
      p.sway = 0 // remove the wobble so only wind moves it sideways
      const x0 = p.x
      stepPetal(p, 0.05, wind, W, H, cfg, rng)
      return p.x - x0
    }
    expect(drift(1)).toBeGreaterThan(0)
    expect(drift(-1)).toBeLessThan(0)
    expect(drift(0)).toBeCloseTo(0, 5)
  })

  it('recycles petals that leave the bottom back above the top', () => {
    const rng = seeded(9)
    const p = createPetal(rng, W, H, cfg, true)
    p.y = H + p.size * 3
    stepPetal(p, 0.016, 0, W, H, cfg, rng)
    expect(p.y).toBeLessThan(0)
  })

  it('wraps sideways exits', () => {
    const rng = seeded(2)
    const p = createPetal(rng, W, H, cfg, true)
    p.x = -p.size * 5
    p.y = 10
    stepPetal(p, 0.001, 0, W, H, cfg, rng)
    expect(p.x).toBeGreaterThan(W / 2)
  })
})
