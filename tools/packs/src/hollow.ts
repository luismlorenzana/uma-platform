// The Farm's Hollow by night: what each region's six places are called, read from the canon's own table
// (`games/farm/battle.md`, "The regions"). The game's rules know a region by id and a place by its part; the names are the
// canon's, so they never sit in this repo. uma-farm#348 asked for them.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Homes } from './homes.ts'

/** The home crossing's region first, each city's mirror by its two covens, and the deep last: the Farm's rules ids. */
export const HOLLOW_REGIONS = ['well', 'storm-steel', 'tide-dream', 'flame-radiance', 'shade-frost', 'gale-thorn', 'deep'] as const
/** Where you come in, three streets, where the region's holder waits, and its camp. */
export const HOLLOW_PARTS = ['way', 'street-1', 'street-2', 'street-3', 'heart', 'camp'] as const
const PAIRS = HOLLOW_REGIONS.slice(1, -1).map((id) => [id, id.split('-')] as const)

/** `hollow-<region>/<part>`: a place id, so its piece is `place/hollow-<region>/<part>`. */
export const hollowPlaceIds = (): string[] => HOLLOW_REGIONS.flatMap((region) => HOLLOW_PARTS.map((part) => `hollow-${region}/${part}`))

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())

/**
 * One row's six places, by part. The canon writes them in one shape: the way in is the first in bold, the camp is the last
 * ("… and **X** for camp"), and the four between, in the table's order, are the three streets and the heart.
 */
export function partsOf(region: string, text: string): Record<(typeof HOLLOW_PARTS)[number], string> {
  const places = text.split(/,\s*/).map((place) => place.trim().replace(/^and\s+/, '').replace(/\s+for camp$/, ''))
  if (places.length !== HOLLOW_PARTS.length) throw new Error(`farm: the canon's region "${region}" has ${places.length} places, not ${HOLLOW_PARTS.length}`)
  const bold = (place: string) => /^\*\*[^*]+\*\*$/.test(place), plain = (place: string) => upper(place.replace(/\*\*/g, '').trim())
  const camp = places.at(-1)!, rest = places.slice(0, -1), way = Math.max(0, rest.findIndex(bold))
  const [street1, street2, street3, heart] = rest.filter((_, i) => i !== way)
  return { way: plain(rest[way]!), 'street-1': plain(street1!), 'street-2': plain(street2!), 'street-3': plain(street3!), heart: plain(heart!), camp: plain(camp) }
}

/** The Hollow's 42 places with their names, or none while the canon has no regions table. A table that's there and changed shape stops the build. */
export function readHollowPlaces(homes: Homes): { id: string; name: string }[] {
  const file = join(homes.canon, 'games/farm/battle.md')
  if (!existsSync(file)) return []
  const lines = readFileSync(file, 'utf8').split(/\r?\n/), start = lines.findIndex((line) => /^## The regions\s*$/.test(line))
  if (start < 0) return []
  const end = lines.findIndex((line, i) => i > start && /^## /.test(line))
  const rows = lines.slice(start + 1, end < 0 ? undefined : end).filter((line) => /^\|\s*\*\*/.test(line)).map(cells)
  if (rows.length !== HOLLOW_REGIONS.length) throw new Error(`farm: the canon's regions table has ${rows.length} regions, not ${HOLLOW_REGIONS.length}`)
  const ids = rows.map((row, i) => {
    if (i === 0) return 'well'
    if (i === rows.length - 1) return 'deep'
    const holder = row.at(-1) ?? ''
    const pair = PAIRS.find(([, covens]) => covens.some((coven) => new RegExp(`\\b${upper(coven)}\\b`).test(holder)))
    if (!pair) throw new Error(`farm: the canon's region "${row[0]}" names no coven the Farm's rules pair`)
    return pair[0]
  })
  if (new Set(ids).size !== ids.length) throw new Error('farm: two of the canon\'s regions belong to the same pair of covens')
  return rows.flatMap((row, i) => Object.entries(partsOf(row[0]!, row[3] ?? '')).map(([part, name]) => ({ id: `hollow-${ids[i]}/${part}`, name })))
}
