// The five temperaments a stand-in Heroine can have (milestone 2), so the friendship road's 132 don't share one voice. What happens is
// the same for everyone; how she goes about it isn't. `bold` is the voice the road was first written in. The other four have their own
// version of a scene in `roads/<game>/friends/voices/<temper>.road`, and borrow bold's until one is written.
//
// Who has which is for a person to say. Our data states it for 31 of the 200, and sorting the rest from the live books didn't work.
export const TEMPERS = ['bold', 'cool', 'gentle', 'grand', 'sly'] as const
export type Temper = (typeof TEMPERS)[number]
export type Voiced = Exclude<Temper, 'bold'>
export const VOICED = TEMPERS.filter((temper): temper is Voiced => temper !== 'bold')

const WHO: Record<Voiced, readonly string[]> = {
  cool: [],
  gentle: [],
  grand: [],
  sly: [],
}
const byId = new Map(VOICED.flatMap((temper) => WHO[temper].map((id) => [id, temper] as const)))

/** Hers, or bold if nobody's said. */
export const temperOf = (heroine: string): Temper => byId.get(heroine) ?? 'bold'
