/**
 * `true` while it is cherry-blossom season.
 *
 * By default that is March and April. Months are numbered from 0 like
 * `Date#getMonth()` (0 = January, 2 = March, 3 = April).
 *
 * ```js
 * if (isSakuraSeason()) new SakuraRain()
 * ```
 *
 * @param date  the date to check, defaults to now
 * @param range first and last month of the season (inclusive); may wrap around
 *              the new year, e.g. `[10, 1]` for November through February
 */
export function isSakuraSeason(
  date: Date = new Date(),
  range: readonly [number, number] = [2, 3],
): boolean {
  const month = date.getMonth()
  const [from, to] = range
  return from <= to ? month >= from && month <= to : month >= from || month <= to
}
