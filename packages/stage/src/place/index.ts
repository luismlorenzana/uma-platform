// `@luismlorenzana/uma-stage/place`: walking a place. Load it with the screen that shows one: it brings three.js.
export * from './budget.js'
export { cardFigure, setFigure, sheetFigure, type PlaceFigure, type WalkSheet } from './figure.js'
export { drawnKit, DRAWN_PIECES, KIT_THEMES, packKit, STOREY_HEIGHT, type DrawnPiece, type KitTheme, type Lamp, type PlaceKit } from './kit.js'
export { lightFor, mixLight, PLACE_LIGHTS, type PlaceLight } from './light.js'
export { edgePin, roadMap, type MappedPlace, type RoadMap } from './map.js'
export { BUBBLE_MS, PlaceView, type PlaceViewPerson, type PlaceViewProps } from './PlaceView.js'
export { REACH } from './walk.js'
export { SAMPLE_PEOPLE, samplePlaces } from './sample.js'
export { PLACE_VIEW, PlaceStage, type Entering, type PlaceMark, type PlacePerson, type PlaceStageOptions } from './stage.js'
// What a place is, and its checks, are in `/formats`, which needs no three.js.
export { parsePlace, placeGrid, placesProblems, seatPeople, type PlaceBuilding, type PlaceDesign, type PlaceDoor, type PlaceProp, type PlaceSpot } from '../formats/place.js'
