// Look: the look slice on the owner's phone: the town square by day and the tavern at night through the look
// stage, the camera families and device tiers, and the phone test, whose numbers are saved for the review.
// `/look?place` is a place you walk instead, with its own phone test. Each is loaded only when it's asked for.
import { lazy } from 'react'

const Slice = lazy(() => import('./LookScreen')), Place = lazy(() => import('./PlaceScreen'))
export default function Look() { return new URLSearchParams(location.search).has('place') ? <Place /> : <Slice /> }
