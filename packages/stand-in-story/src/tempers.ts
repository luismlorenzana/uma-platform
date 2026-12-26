// How she'd say it. Every Heroine without a road of her own plays the same golden one, so what happens is the same, and these
// five are how she goes about it. `bold` is the voice the roads are written in. Another has its own version of a scene in
// `voices/<temper>.road`, and borrows bold's until one is written.
//
// Which one is hers comes with her in the registers. It's never a list here.
export const TEMPERS = ['bold', 'cool', 'gentle', 'grand', 'sly'] as const
export type Temper = (typeof TEMPERS)[number]
export type Voiced = Exclude<Temper, 'bold'>
export const VOICED = TEMPERS.filter((temper): temper is Voiced => temper !== 'bold')
