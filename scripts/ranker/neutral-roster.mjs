import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'

export const GROUPS = Object.freeze(Array.from({ length: 5 }, (_, index) => Object.freeze({
  id: `group-${index + 1}`, label: `Group ${index + 1}`,
})))

const soulId = /^soul-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const displayName = /^\p{L}[\p{L}\p{M}.]*(?:[ '’–-]\p{L}[\p{L}\p{M}.]*)*$/u
const personalityKeyword = /^\p{Ll}[\p{Ll}\p{M}]*(?:[ -]\p{Ll}[\p{Ll}\p{M}]*){0,2}$/u
const revision = value => Number.isSafeInteger(value) && value > 0
const exactFields = (value, fields) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field))
class InvalidNeutralRoster extends Error {}
const reject = message => { throw new InvalidNeutralRoster(message) }

export function validateRoster(roster) {
  if (!exactFields(roster, ['schemaVersion', 'revision', 'souls']) || roster.schemaVersion !== 1 ||
      !revision(roster.revision) || !Array.isArray(roster.souls)) reject('Invalid neutral roster header or fields.')

  const ids = new Set()
  for (const row of roster.souls) {
    if (!exactFields(row, ['id', 'displayName', 'keywords']) || typeof row.id !== 'string' || !soulId.test(row.id) ||
        typeof row.displayName !== 'string' || row.displayName.length > 80 || !displayName.test(row.displayName) ||
        !Array.isArray(row.keywords) || row.keywords.length < 2 || row.keywords.length > 5 ||
        row.keywords.some(word => typeof word !== 'string' || word.length > 32 || !personalityKeyword.test(word)) ||
        new Set(row.keywords.map(word => word.normalize('NFC'))).size !== row.keywords.length) {
      reject('Invalid soul row. Use an opaque ID, a display name and two to five personality keywords.')
    }
    if (ids.has(row.id)) reject('Repeated soul ID.')
    ids.add(row.id)
  }
  return ids
}

/** Validate the neutral-only handoff. Prior IDs stay in the canon even after leaving active placement. */
export function neutralRosterExport(roster, placement, previousRoster) {
  const ids = validateRoster(roster)
  if (previousRoster !== undefined) {
    const oldIds = validateRoster(previousRoster)
    if (roster.revision <= previousRoster.revision || [...oldIds].some(id => !ids.has(id))) {
      reject('A roster revision must advance and retain every previously assigned soul ID.')
    }
  }

  if (!exactFields(placement, ['schemaVersion', 'revision', 'rosterRevision', 'slots']) || placement.schemaVersion !== 1 ||
      !revision(placement.revision) || placement.rosterRevision !== roster.revision || !Array.isArray(placement.slots)) {
    reject('Invalid placement header or roster revision.')
  }
  const placed = new Set()
  const positions = new Set()
  const counts = new Map()
  for (const row of placement.slots) {
    if (!exactFields(row, ['soulId', 'group', 'tier', 'slot']) || !ids.has(row.soulId) ||
        !GROUPS.some(group => group.id === row.group) || !Number.isInteger(row.tier) || row.tier < 1 || row.tier > 4 ||
        !Number.isInteger(row.slot) || row.slot < 1 || row.slot > 9999) reject('Invalid official placement row.')

    const band = `${row.group}:${row.tier}`
    const position = `${band}:${row.slot}`
    if (placed.has(row.soulId) || positions.has(position)) reject('Repeated soul placement or occupied slot.')
    placed.add(row.soulId)
    positions.add(position)
    counts.set(band, (counts.get(band) ?? 0) + 1)
  }
  if (counts.size !== 20 || [...counts.values()].some(count => count !== 10)) {
    reject('The official roster needs ten placements per group and tier.')
  }
  if (roster.revision === 1 && placed.size !== ids.size) reject('The first roster must contain exactly the official placements.')

  return {
    schemaVersion: 1,
    groups: GROUPS,
    rosterRevision: roster.revision,
    placementRevision: placement.revision,
    souls: roster.souls.map(({ id, displayName, keywords }) => ({ id, displayName, keywords: [...keywords] }))
      .sort((left, right) => left.id.localeCompare(right.id)),
    placements: placement.slots.map(({ soulId, group, tier, slot }) => ({ soulId, group, tier, slot }))
      .sort((left, right) => left.group.localeCompare(right.group) || left.tier - right.tier || left.slot - right.slot),
  }
}

if (process.argv[1] && existsSync(process.argv[1]) && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const { positionals, values } = parseArgs({ allowPositionals: true, options: { previous: { type: 'string' }, check: { type: 'boolean' } } })
    if (positionals.length !== 2) reject('Provide the neutral roster and placement JSON files.')
    const read = path => {
      try { return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, '')) }
      catch { return reject('Could not read neutral roster input as JSON.') }
    }
    const roster = read(positionals[0])
    if (roster?.revision > 1 && !values.previous) reject('Provide the previous canon roster to check ID continuity.')
    const output = neutralRosterExport(roster, read(positionals[1]), values.previous ? read(values.previous) : undefined)
    const result = values.check ? { souls: output.souls.length, placements: output.placements.length } : output
    console.log(JSON.stringify(result, null, 2))
  } catch (error) {
    // The validators use fixed messages. Runtime errors and command arguments may include input text.
    console.error(error instanceof InvalidNeutralRoster ? error.message : 'Could not validate the neutral roster inputs.')
    process.exitCode = 1
  }
}
