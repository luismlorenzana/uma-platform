// A sample, for the tests and the phone run: a corner with three doors and five people, and what's behind each door. Nobody and
// nowhere from any game. `SAMPLE_PLACES` uses only what every drawn kit has, so it can be seen in all three looks. Pure.
import type { PlaceDesign } from '../formats/index.js'

const ground = { p: { floor: 'path' }, r: { floor: 'road' }, g: { floor: 'grass' }, w: { floor: 'water', blocks: true as const }, f: { floor: 'floor' }, t: { floor: 'tiles' }, c: { floor: 'rug' } }

const corner = (kit: string): PlaceDesign => ({
  id: 'corner', kit, around: 'grass', ground,
  cells: [
    'pppppppppppppppppppppppppppp',
    'pppppppppppppppppppppppppppp',
    'pppppppppppppppppppppppppppp',
    'pppppppppppppppppppppppppppp',
    'pppppppppppppppppppppppppppp',
    'pppppppppppppppppppppppppppp',
    'pppppppppppppppppppppppppppp',
    'ggggggppppttttttttppppgggggg',
    'ggggggppppttttttttppppgggggg',
    'ggggggppppttttttttppppgggggg',
    'gggggNppppttttttttppppgggggg',
    'pppppppppptttttttttppppppppp',
    'pppppppppppppppppppppppppppp',
    'pppppppppppppppppppppppppppp',
    'rrrrrrrrrrrrrrrrrrrrrrrrrrrr',
    'rrrrrrrrrrrrrrrrrrrrrrrrrrrr',
    'pppppppppppppppppppppppppppp',
    'ggggggggppppgggggggggwwwwwww',
    'ggggggggppppgggggggggwwwwwww',
    'ggggggggppppggggggggwwwwwwww',
  ],
  heights: Array.from({ length: 20 }, (_, z) => (z >= 7 && z <= 9 ? '1111110000000000000000000000' : '0'.repeat(28))),
  buildings: [
    { id: 'cafe', x: 2, z: 0, w: 8, d: 6, storeys: 2, door: 2, style: 'shop' },
    { id: 'hall', x: 11, z: -2, w: 8, d: 8, storeys: 2, door: 1, style: 'hall' },
    { id: 'house', x: 20, z: 0, w: 6, d: 6, storeys: 3 },
    { id: 'left', x: -8, z: 3, w: 6, d: 8, storeys: 2 },
    { id: 'right', x: 30, z: 5, w: 6, d: 6, storeys: 1 },
    { id: 'near', x: 13, z: 18, w: 6, d: 4, storeys: 1 },
  ],
  props: [
    { piece: 'fountain', x: 14.5, z: 9.5, solid: { w: 3, d: 3 } },
    { piece: 'lamp', x: 9.5, z: 7.5 }, { piece: 'lamp', x: 18.5, z: 7.5 }, { piece: 'lamp', x: 6.5, z: 13.5 }, { piece: 'lamp', x: 21.5, z: 13.5 },
    { piece: 'tree', x: 2.5, z: 8.5 }, { piece: 'tree', x: 24.5, z: 8.5 }, { piece: 'tree', x: 26.5, z: 10.5, scale: 0.8 }, { piece: 'pine', x: 4.5, z: 18.5 }, { piece: 'tree', x: -4, z: 16 }, { piece: 'pine', x: -6, z: -3 }, { piece: 'pine', x: 28.5, z: -3 }, { piece: 'pine', x: 33, z: 0 }, { piece: 'tree', x: 9.8, z: -5 }, { piece: 'pine', x: 19.6, z: -6 },
    { piece: 'bush', x: 0.5, z: 9.5 }, { piece: 'bush', x: 22.5, z: 10.5 }, { piece: 'flowers', x: 22.5, z: 7.5, solid: false }, { piece: 'flowers', x: 23.6, z: 7.6, solid: false }, { piece: 'flowers', x: 4.4, z: 7.5, solid: false }, { piece: 'flowers', x: 12.5, z: 18.4, solid: false },
    { piece: 'bench', x: 11, z: 12.5, turn: 180, solid: { w: 2, d: 1 } }, { piece: 'bench', x: 24, z: 12.5, turn: 180, solid: { w: 2, d: 1 } },
    { piece: 'planter', x: 3, z: 6.5, solid: { w: 2, d: 1 } }, { piece: 'planter', x: 22, z: 6.5, solid: { w: 2, d: 1 } },
    { piece: 'stall', x: 20.5, z: 10, solid: { w: 3, d: 2 } }, { piece: 'crate', x: 18.5, z: 10.5, turn: 12 }, { piece: 'barrel', x: 18.5, z: 11.5 },
    { piece: 'table', x: 8, z: 9.5, scale: 0.9 }, { piece: 'chair', x: 7, z: 9.5, turn: 90, solid: false }, { piece: 'chair', x: 9, z: 9.5, turn: -90, solid: false },
    { piece: 'sign', x: 10.5, z: 6.5 }, { piece: 'board', x: 18, z: 6.5, solid: { w: 2, d: 1 } }, { piece: 'banner', x: 11.5, z: 6.4 }, { piece: 'arch', x: 10, z: 19.4, solid: false },
  ],
  doors: [
    { id: 'cafe', x: 6, z: 6, wide: 2, side: 'n', to: { place: 'cafe', door: 'street' } },
    { id: 'hall', x: 13, z: 6, wide: 2, side: 'n', to: { place: 'hall', door: 'steps' } },
    { id: 'park', x: 8, z: 19, wide: 4, side: 's', to: { place: 'park', door: 'gate' } },
  ],
  spots: [
    { id: 'by-the-fountain', x: 11, z: 9, faces: 'right' },
    { id: 'at-the-table', x: 7, z: 10, faces: 'right', parts: ['morning', 'day', 'dusk'] },
    { id: 'the-stall', x: 20, z: 12, faces: 'front', parts: ['morning', 'day'] },
    { id: 'the-terrace', x: 3, z: 9, faces: 'front' },
    { id: 'the-crossing', x: 17, z: 13, faces: 'left' },
    { id: 'under-the-lamp', x: 22, z: 13, faces: 'front', parts: ['dusk', 'night'] },
    { id: 'the-hall-steps', x: 16, z: 7, faces: 'front', for: ['e'] },
  ],
  start: { x: 14, z: 12, faces: 'back' },
})

const cafe = (kit: string): PlaceDesign => ({
  id: 'cafe', kit, ground,
  cells: [
    '##############',
    '#ffffffffffff#',
    '#ffffffffffff#',
    '#ffffffffffff#',
    '#ffffccccffff#',
    '#ffffccccffff#',
    '#ffffffffffff#',
    '#ffffffffffff#',
    '######ff######',
  ],
  buildings: [],
  props: [
    { piece: 'shelf', x: 3, z: 1.4, solid: { w: 2, d: 1 } }, { piece: 'shelf', x: 5, z: 1.4, solid: { w: 2, d: 1 } }, { piece: 'counter', x: 4, z: 3.4, solid: { w: 2, d: 1 } }, { piece: 'counter', x: 2, z: 3.4, solid: { w: 2, d: 1 } }, { piece: 'lantern', x: 4.6, z: 3.4, y: 1.03, solid: false },
    { piece: 'stool', x: 2.5, z: 4.5 }, { piece: 'stool', x: 4.5, z: 4.5 }, { piece: 'table', x: 11, z: 2.6, solid: { w: 2, d: 1 } }, { piece: 'lantern', x: 11, z: 2.6, y: 0.8, solid: false }, { piece: 'chair', x: 10, z: 3.4, turn: 180, solid: false },
    { piece: 'table', x: 11, z: 6.5, solid: { w: 2, d: 1 } }, { piece: 'lantern', x: 11, z: 6.5, y: 0.8, solid: false }, { piece: 'plant', x: 12.5, z: 1.5 }, { piece: 'plant', x: 1.5, z: 7.5 }, { piece: 'board', x: 8, z: 1.4, solid: { w: 2, d: 1 } },
  ],
  doors: [{ id: 'street', x: 6, z: 8, wide: 2, side: 's', to: { place: 'corner', door: 'cafe' } }],
  spots: [{ id: 'behind-the-counter', x: 3, z: 2, faces: 'front' }, { id: 'the-window-table', x: 9, z: 3, faces: 'right' }, { id: 'the-rug', x: 8, z: 5, faces: 'left' }],
  start: { x: 6, z: 7, faces: 'back' }, light: { morning: 'indoor', day: 'indoor', dusk: 'indoor', night: 'indoor-night' },
})

const hall = (kit: string): PlaceDesign => ({
  id: 'hall', kit, ground,
  cells: [
    '################',
    '#tttttttttttttt#',
    '#tttttttttttttt#',
    '#ttttttNNtttttt#',
    '#ttttttcctttttt#',
    '#ttttttcctttttt#',
    '#ttttttcctttttt#',
    '#ttttttcctttttt#',
    '#ttttttcctttttt#',
    '#######cc#######',
  ],
  heights: ['0'.repeat(16), '0111111111111110', '0111111111111110', '0'.repeat(16), ...Array.from({ length: 6 }, () => '0'.repeat(16))],
  buildings: [],
  props: [
    { piece: 'desk', x: 8, z: 1.8, solid: { w: 2, d: 1 } }, { piece: 'banner', x: 4.5, z: 1.4 }, { piece: 'banner', x: 11.5, z: 1.4 }, { piece: 'screen', x: 13.5, z: 1.5 }, { piece: 'shelf', x: 2.4, z: 1.4, solid: { w: 2, d: 1 } },
    { piece: 'bench', x: 3.5, z: 5.5, turn: 90 }, { piece: 'bench', x: 12.5, z: 5.5, turn: -90 }, { piece: 'lamp', x: 5.5, z: 4.5, scale: 0.8 }, { piece: 'lamp', x: 10.5, z: 4.5, scale: 0.8 }, { piece: 'plant', x: 1.5, z: 8.5 }, { piece: 'plant', x: 14.5, z: 8.5 },
  ],
  doors: [{ id: 'steps', x: 7, z: 9, wide: 2, side: 's', to: { place: 'corner', door: 'hall' } }],
  spots: [{ id: 'the-desk', x: 9, z: 2, faces: 'front' }, { id: 'the-bench', x: 4, z: 5, faces: 'right' }],
  start: { x: 7, z: 8, faces: 'back' }, light: { morning: 'indoor', day: 'indoor', dusk: 'indoor', night: 'indoor-night' },
})

const park = (kit: string): PlaceDesign => ({
  id: 'park', kit, around: 'grass', ground,
  cells: [
    'ggggggggpppggggggggg', 'ggggggggpppggggggggg', 'ggggggggppppgggggggg', 'gggggggggppppggggggg', 'ggggwwwwggpppggggggg', 'gggwwwwwwggpppgggggg', 'gggwwwwwwggpppgggggg', 'ggggwwwwwgpppggggggg',
    'gggggwwwggppgggggggg', 'gggggggppppggggggggg', 'ggggggpppggggggggggg', 'gggggggggggggggggggg',
  ],
  buildings: [],
  props: [
    { piece: 'arch', x: 9.5, z: 0.4, solid: false }, { piece: 'tree', x: 2.5, z: 2.5 }, { piece: 'tree', x: 16.5, z: 3.5 }, { piece: 'tree', x: 17.5, z: 8.5 }, { piece: 'pine', x: 1.5, z: 9.5 }, { piece: 'pine', x: 14.5, z: 1.5 }, { piece: 'pine', x: 22, z: 2 }, { piece: 'tree', x: -3, z: 5 }, { piece: 'pine', x: 5, z: -4 }, { piece: 'pine', x: 14, z: -5 },
    { piece: 'bench', x: 14.5, z: 5.5, turn: -90 }, { piece: 'lamp', x: 9.5, z: 5.5 }, { piece: 'bush', x: 12.5, z: 9.5 }, { piece: 'bush', x: 5.5, z: 2.5 }, { piece: 'flowers', x: 3.5, z: 8.6, solid: false }, { piece: 'flowers', x: 9.4, z: 7.6, solid: false }, { piece: 'flowers', x: 15.4, z: 9.4, solid: false },
  ],
  doors: [{ id: 'gate', x: 8, z: 0, wide: 3, side: 'n', to: { place: 'corner', door: 'park' } }],
  spots: [{ id: 'the-water', x: 9, z: 6, faces: 'left' }, { id: 'the-park-bench', x: 13, z: 6, faces: 'left' }],
  start: { x: 9, z: 2, faces: 'front' },
})

/** The sample's four places, in one of the drawn kits. */
export const samplePlaces = (kit: string): PlaceDesign[] => [corner(kit), cafe(kit), hall(kit), park(kit)]
export const SAMPLE_PEOPLE = ['a', 'b', 'c', 'd', 'e'] as const
