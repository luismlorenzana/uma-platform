// `@luismlorenzana/uma-stage/place`: walking a place. Load it with the screen that shows one: it brings three.js.
export * from './budget.js'
export { cardFigure, setFigure, sheetFigure, type PlaceFigure, type WalkSheet } from './figure.js'
export { drawnKit, DRAWN_PIECES, KIT_THEMES, packKit, STOREY_HEIGHT, type DrawnKitOptions, type DrawnPiece, type KitTheme, type Lamp, type PlaceKit } from './kit.js'
export { lightFor, mixLight, PLACE_LIGHTS, SEASON_LIGHTS, tintLight, type LightTint, type LightWorld, type PlaceLight } from './light.js'
export { KIT_BIOMES, kitBiome, kitPalette, PLACE_SEASONS, type KitBiome, type KitOptions, type KitPaint, type KitPalette, type KitWorld, type Season } from './palette.js'
export { PLACE_WEATHERS, WEATHER, WeatherLayer, weatherFor, type PlaceWeather, type SkyWeather } from './weather.js'
export { PlaceView, type PlaceViewPerson, type PlaceViewProps } from './PlaceView.js'
export { SAMPLE_PEOPLE, samplePlaces } from './sample.js'
export { PLACE_VIEW, PlaceStage, type Entering, type PlaceMark, type PlacePerson, type PlaceStageOptions } from './stage.js'
// What a place is, and its checks, are in `/formats`, which needs no three.js.
export { parsePlace, placeGrid, placesProblems, seatPeople, type PlaceBuilding, type PlaceDesign, type PlaceDoor, type PlaceProp, type PlaceSpot } from '../formats/place.js'
