// The Farm's Hollow: the regions' places named from the canon's own table, here an invented one in the same shape.
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { read } from '../src/compile.ts'
import { HOLLOW_PARTS, HOLLOW_REGIONS, hollowPlaceIds, partsOf, readHollowPlaces } from '../src/hollow.ts'
import { REGIONS, writeHomes } from './homes.ts'

const folder = mkdtempSync(join(tmpdir(), 'hollow-'))
afterAll(() => rmSync(folder, { recursive: true, force: true }))
const homes = writeHomes(join(folder, 'homes'))
const canonWith = (name: string, table: string) => {
  const canon = join(folder, name)
  mkdirSync(join(canon, 'games/farm'), { recursive: true })
  writeFileSync(join(canon, 'games/farm/battle.md'), `# The Hollow\n\n## The regions\n\n| R | L | K | P | H |\n|---|---|---|---|---|\n${table}\n`)
  return { canon, story: homes.story }
}

describe('the Hollow’s places', () => {
  it('reads a row by its shape: the first in bold is the way in, the last is the camp, and the four between go in order', () => {
    expect(partsOf('a', '**Empty Vault**, Stub Walk, Bell Ring, Pledge Gallery, Pillion Slope, and **Rust Cage** for camp')).toEqual({ way: 'Empty Vault', 'street-1': 'Stub Walk', 'street-2': 'Bell Ring', 'street-3': 'Pledge Gallery', heart: 'Pillion Slope', camp: 'Rust Cage' })
    // The deep's way in is the first in bold wherever it stands, and a name that starts small starts big on a sign.
    expect(partsOf('b', 'Common Seat, Open Desk, Post Bridge, **the Last Stair**, Witness Ledge, and **Shut Door**')).toEqual({ way: 'The Last Stair', 'street-1': 'Common Seat', 'street-2': 'Open Desk', 'street-3': 'Post Bridge', heart: 'Witness Ledge', camp: 'Shut Door' })
  })
  it('names all forty-two, each region by the Farm’s rules id', () => {
    const places = readHollowPlaces(homes)
    expect(places.map(({ id }) => id)).toEqual(hollowPlaceIds())
    expect(places).toHaveLength(HOLLOW_REGIONS.length * HOLLOW_PARTS.length)
    const name = (id: string) => places.find((place) => place.id === id)?.name
    expect([name('hollow-well/way'), name('hollow-storm-steel/heart'), name('hollow-tide-dream/camp'), name('hollow-gale-thorn/street-2'), name('hollow-deep/way')]).toEqual(['Pebble Step', 'Pillion Slope', 'Ebb Camp', 'Old Relay', 'The Last Stair'])
  })
  it('puts them in the Farm’s pack, and in nobody else’s', () => {
    const ids = (game: 'farm' | 'quest') => read(game, homes).standIn.filter(({ id }) => id.startsWith('place/hollow-')).map(({ id }) => id)
    expect(ids('farm')).toHaveLength(42)
    expect(read('farm', homes).standIn.find(({ id }) => id === 'place/hollow-flame-radiance/street-3')?.data).toEqual({ name: 'Dry Basin' })
    expect(ids('quest')).toEqual([])
  })
  it('has none while the canon has no table, and stops when the table changes shape', () => {
    expect(readHollowPlaces({ canon: join(folder, 'nowhere'), story: homes.story })).toEqual([])
    expect(() => readHollowPlaces(canonWith('six', REGIONS.slice(1).join('\n')))).toThrow('has 6 regions, not 7')
    expect(() => readHollowPlaces(canonWith('short', [REGIONS[0]!.replace('Odd Drawer, ', ''), ...REGIONS.slice(1)].join('\n')))).toThrow('has 5 places, not 6')
    expect(() => readHollowPlaces(canonWith('nocoven', [REGIONS[0]!, REGIONS[1]!.replace('Steel', 'Brass'), ...REGIONS.slice(2)].join('\n')))).toThrow('names no coven')
    expect(() => readHollowPlaces(canonWith('twice', [REGIONS[0]!, REGIONS[1]!, REGIONS[1]!, ...REGIONS.slice(3)].join('\n')))).toThrow('same pair')
  })
})
