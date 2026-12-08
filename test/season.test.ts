import { describe, expect, it } from 'vitest'
import { isSakuraSeason } from '../src/season'

describe('isSakuraSeason', () => {
  it('is true in March and April by default', () => {
    expect(isSakuraSeason(new Date(2027, 2, 1))).toBe(true) // March
    expect(isSakuraSeason(new Date(2027, 3, 30))).toBe(true) // April
  })

  it('is false outside March and April', () => {
    expect(isSakuraSeason(new Date(2027, 1, 28))).toBe(false) // February
    expect(isSakuraSeason(new Date(2027, 4, 1))).toBe(false) // May
    expect(isSakuraSeason(new Date(2026, 11, 7))).toBe(false) // December
  })

  it('accepts a custom range', () => {
    expect(isSakuraSeason(new Date(2027, 9, 10), [9, 10])).toBe(true)
    expect(isSakuraSeason(new Date(2027, 2, 10), [9, 10])).toBe(false)
  })

  it('supports a range that wraps around the new year', () => {
    const winter: [number, number] = [10, 1] // Nov – Feb
    expect(isSakuraSeason(new Date(2026, 11, 7), winter)).toBe(true)
    expect(isSakuraSeason(new Date(2027, 0, 7), winter)).toBe(true)
    expect(isSakuraSeason(new Date(2027, 5, 7), winter)).toBe(false)
  })
})
