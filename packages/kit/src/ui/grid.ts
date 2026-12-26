/** Splits a long list into stable virtual rows. Invalid column counts collapse safely to one. */
export function gridRows<T>(items: readonly T[], columns: number): T[][] {
  const width = Math.max(1, Math.floor(Number.isFinite(columns) ? columns : 1))
  const rows: T[][] = []
  for (let index = 0; index < items.length; index += width) rows.push(items.slice(index, index + width))
  return rows
}
