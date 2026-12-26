// The day as a place you walk, with uma-stage's sample place in it: each of Life's areas is one of its four, and a door goes to the next.
// A game's own is this, with its own places. `?place=1` on the demo.
import { useGame } from '@luismlorenzana/uma-engine/react'
import { drawnKit, PlaceView, samplePlaces, sheetFigure, type PlaceStage } from '@luismlorenzana/uma-stage/place'
import { standIn } from '@luismlorenzana/uma-stand-in-art'
import { useMemo, useRef, useState } from 'react'
import { MAPS, type LifeState } from '../src/index.js'
import type { DayPlaceProps } from '../src/react/index.js'

const KIT = { farm: 'city', quest: 'kingdom', cyberpunk: 'ship' } as const, LIGHT = { first: 'morning', second: 'day', evening: 'dusk' } as const

export default function CityDay({ area, onArea, people, onVisit, busy }: DayPlaceProps) {
  const { config: { game }, person, place: named, state, settings } = useGame(), areas = MAPS[game].areas, places = useMemo(() => samplePlaces(KIT[game]), [game])
  const place = places[Math.max(0, areas.findIndex(({ id }) => id === area)) % places.length]!, [through, setThrough] = useState<string>(), stage = useRef<PlaceStage | null>(null)
  const here = useMemo(() => people.filter((p) => p.area === area).map((p) => ({ id: p.heroine, name: p.known ? person(p.heroine)?.short ?? person(p.heroine)?.name ?? p.heroine : 'someone new', quiet: !p.may, ...(!p.known && { mark: '?' }) })), [people, area, person])
  const areaOf = (id: string) => areas[places.findIndex((p) => p.id === id)]?.id ?? area
  Object.assign(window, { stage })
  return <PlaceView stage={stage} place={place} title={named(area)?.name ?? area} part={LIGHT[state<LifeState>('life')!.part]} walker="you" people={here} busy={busy} still={settings.still}
    kits={() => drawnKit(KIT[game])} doorName={(door) => named(areaOf(door.to.place))?.name ?? 'the next street'} {...(through && { through })}
    figures={async (id) => { const art = standIn({ kind: 'sprite', subject: id, game }), img = new Image(); img.src = art.url; await img.decode(); return sheetFigure(img, art.sheet!) }}
    onDoor={(door) => { setThrough(door.to.door); onArea(areaOf(door.to.place)) }} onTalk={onVisit} />
}
