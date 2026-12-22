// The beat sheet: every piece of a Heroine's road, what it must do for the player, and its length. All three games share
// this list and nothing else. docs/beat-sheet.md is the version to read; this is the version the checker runs.

export const TIERS = ['met', 'friend', 'trusted', 'dating', 'true-love'] as const
export type Tier = (typeof TIERS)[number]

export type Part = 'opening' | 'battle' | 'tiers' | 'talks' | 'table' | 'evenings' | 'dates' | 'calendar' | 'perks' | 'ending'
export const PARTS: readonly Part[] = ['opening', 'battle', 'tiers', 'talks', 'table', 'evenings', 'dates', 'calendar', 'perks', 'ending']

export interface Beat {
  id: string
  part: Part
  /** What it must do for the player. */
  does: string
  /** Words on its longest path, fewest and most. */
  words: [number, number]
  /** The tier this scene earns. */
  earns?: Tier
  /** Needs a choice the player makes. */
  choice?: boolean
  /** Needs an option that turns her down, and she takes it well. The option's id is "not-yet". */
  notYet?: boolean
  battle?: boolean
}

export const COUNTS = { talksPerTier: 6, meals: 4, gifts: 4, dates: 7, seasons: 4, afters: 3, evenings: 3 } as const
/** Uma Cyberpunk has more: some for her night channel, before the ship reaches her, and some for aboard (UC66). */
export const MORE = { farm: {}, quest: {}, cyberpunk: { met: 12, friend: 10, meals: 5, evenings: 4 } } as const satisfies Record<string, Partial<Record<string, number>>>
export const FESTIVAL: Record<'farm' | 'quest' | 'cyberpunk', string> = {
  farm: 'lantern-night', quest: 'tourney-of-five', cyberpunk: 'charter-day',
}

const numbered = (count: number, make: (n: number) => Beat): Beat[] => Array.from({ length: count }, (_, i) => make(i + 1))

const GIFT = ['A gift she loves', 'A gift she likes', 'A gift that misses, and is still a good moment', 'The gift she gives you']
const MEAL = ['A quick bite: you eat together for the first time', 'She cooks, or you do, and it goes wrong', 'Somebody else feeds you both, and has opinions', 'Late, tired and only the two of you']
const DATE = [
  'The date that fits any day and any place', 'A work date: it starts at her work', 'A ride or a journey', 'A show, with an audience that misbehaves',
  'Water: the most fan-service of the seven', 'Dancing, or being taught something badly', 'A day trip that goes wrong and gets better',
]

/** What she says in a fight, for the RPGs that asked. Quest writes its own. Eight words at most on Cyberpunk's radio. */
export const BATTLE: Record<'farm' | 'quest' | 'cyberpunk', [name: string, does: string][]> = {
  farm: [
    ['first-bloom', 'The first fight: her colour comes'], ['first-again', 'The first fight: one is down, and she goes again'],
    ['first-hint', 'The first fight, lost: what she saw'],
  ],
  quest: [],
  cyberpunk: [
    ['first-1', 'The first fight: get to the side the gun is on'], ['first-2', 'The first fight: her back is turned'],
    ['first-3', 'The first fight: hold your Charge'], ['first-4', 'The first fight: it takes two of them'],
    ['first-5', 'The first fight: high ground, and a friend joins in'], ['first-6', 'The first fight, won: who are you?'],
    ['break', 'She breaks a part'], ['kneel', 'A foe kneels'], ['cover', 'She covers a friend'], ['win', 'They win'],
  ],
}
/** Words a player reads before the first choice, and before the first fight. At a phone's pace, a minute and three. */
export const PACE = { choice: 220, fight: 640 } as const

export function beats(game: 'farm' | 'quest' | 'cyberpunk'): Beat[] {
  const more: Partial<Record<string, number>> = MORE[game]
  const aboard = game === 'cyberpunk'
  return [
    { id: 'opening-1', part: 'opening', does: 'Her place and the trouble. Make the player want to protect this street before anything happens to it', words: [280, 540], choice: true },
    { id: 'opening-2', part: 'opening', does: 'What she does about it. She acts, and it costs her something', words: [300, 580], battle: true },
    { id: 'gathering', part: 'opening', does: 'Five women who disagree, and leave together', words: [340, 620] },

    ...BATTLE[game].map(([name, does]): Beat => ({ id: `battle/${name}`, part: 'battle', does, words: [2, aboard ? 8 : 16] })),

    { id: 'met', part: 'tiers', does: 'You two meet. She wants something small and funny, and you are in the way of it', words: [250, 480], earns: 'met', choice: true },
    { id: 'friend-1', part: 'tiers', does: 'She lets you into her day', words: [250, 500], earns: 'friend', choice: true },
    { id: 'friend-2', part: 'tiers', does: aboard ? 'She comes aboard, and knows your voice before your face' : 'You two against something silly', words: [250, 560], choice: true },
    { id: 'friend-3', part: 'tiers', does: 'The night it stops being only friendly, though neither says so', words: [250, 500], choice: true },
    { id: 'trusted', part: 'tiers', does: 'She tells you what she tells nobody. The jokes stop', words: [280, 540], earns: 'trusted', choice: true },
    { id: 'courtship', part: 'tiers', does: 'One asks, the other answers, both in plain words', words: [280, 560], earns: 'dating', choice: true, notYet: true },
    { id: 'true-love', part: 'tiers', does: "Her world's promise: a wedding, an oath or a vow", words: [360, 700], earns: 'true-love', choice: true, notYet: true },

    ...TIERS.flatMap((tier) => numbered(more[tier] ?? COUNTS.talksPerTier, (n) => ({
      id: `talk/${tier}/${n}`, part: 'talks' as const, does: 'A minute with her. Somebody wants something, and it turns once', words: [40, 170] as [number, number],
    }))),

    ...numbered(more.meals ?? COUNTS.meals, (n) => ({ id: `meal/${n}`, part: 'table', does: MEAL[n - 1] ?? 'Another one, once she is aboard', words: [60, 190] })),
    ...numbered(COUNTS.gifts, (n) => ({ id: `gift/${n}`, part: 'table', does: GIFT[n - 1]!, words: [35, 140] })),

    ...numbered(more.evenings ?? COUNTS.evenings, (n): Beat => ({ id: `out/${n}`, part: 'evenings', does: 'An evening out before you’re dating. Nobody says anything, and it ends at her door', words: [150, 380], choice: true })),

    ...numbered(COUNTS.dates, (n) => ({ id: `date/${n}`, part: 'dates' as const, does: DATE[n - 1]!, words: [150, 380] as [number, number] })).flatMap((date) => [
      date,
      { id: `${date.id}/invite`, part: 'dates' as const, does: 'She asks you to stay, her own way', words: [35, 140] as [number, number], choice: true },
      { id: `${date.id}/night`, part: 'dates' as const, does: 'Ember: she leads, at least two of the notch’s beats, and the door closes', words: [90, 240] as [number, number] },
      { id: `${date.id}/morning`, part: 'dates' as const, does: 'Makes plain what kind of night it was, and is funny or tender about it', words: [40, 160] as [number, number] },
      { id: `${date.id}/not-tonight`, part: 'dates' as const, does: 'She takes it lightly and means it. The date still counts', words: [20, 90] as [number, number] },
    ]),

    ...numbered(COUNTS.seasons, (n) => ({ id: `season/${n}`, part: 'calendar', does: 'One small scene that could only happen in this season', words: [60, 220] })),
    { id: 'birthday', part: 'calendar', does: 'Her birthday, and what she does about people noticing', words: [100, 300] },
    { id: 'late-birthday', part: 'calendar', does: 'You missed it. She kept you a slice, and she isn’t making a point', words: [70, 200], choice: true },
    { id: `festival/${FESTIVAL[game]}`, part: 'calendar', does: "The year's biggest day, from beside her", words: [150, 400] },

    { id: 'perk/friend', part: 'perks', does: 'She covers you, in her own words', words: [4, 22] },
    { id: 'perk/trusted', part: 'perks', does: 'She hands on a turn, or takes one', words: [4, 22] },
    { id: 'perk/dating', part: 'perks', does: 'She fights like somebody who is loved. Never a trade', words: [4, 22] },
    { id: 'perk/true-love', part: 'perks', does: 'The two of you together', words: [4, 22] },

    { id: 'ending', part: 'ending', does: 'Hers alone: where the road was going since the first scene', words: [280, 640] },
    ...numbered(COUNTS.afters, (n) => ({ id: `after/${n}`, part: 'ending' as const, does: 'Life goes on, and it is good', words: [60, 220] as [number, number] })),
  ]
}

const TALK = 'A minute with her. Somebody wants something, and it turns once'
/** The friendship road (src/hold.ts): the same shape as far as Trusted, then an ending about the two of you as friends. */
export function friendBeats(game: 'farm' | 'quest' | 'cyberpunk'): Beat[] {
  return [
    { id: 'met', part: 'tiers', does: 'She has started something daft, on her own, and there is room in it for one more', words: [220, 560], earns: 'met', choice: true },
    { id: 'friend-1', part: 'tiers', does: 'The first time you do it together, and it is better with two', words: [230, 560], earns: 'friend', choice: true },
    { id: 'friend-2', part: 'tiers', does: 'Other people find it. She is generous about it', words: [230, 560], choice: true },
    { id: 'friend-3', part: 'tiers', does: 'A long night, and you both see it through', words: [230, 560], choice: true },
    { id: 'trusted', part: 'tiers', does: 'What it was like before you came, which she tells nobody. The jokes stop', words: [260, 600], earns: 'trusted', choice: true },
    ...(['met', 'friend', 'trusted'] as const).flatMap((tier) => numbered(COUNTS.talksPerTier, (n): Beat => ({ id: `talk/${tier}/${n}`, part: 'talks', does: TALK, words: [35, 220] }))),
    ...numbered(COUNTS.meals, (n): Beat => ({ id: `meal/${n}`, part: 'table', does: MEAL[n - 1]!, words: [50, 190] })),
    ...numbered(COUNTS.gifts, (n): Beat => ({ id: `gift/${n}`, part: 'table', does: GIFT[n - 1]!, words: [25, 140] })),
    ...numbered(COUNTS.evenings, (n): Beat => ({ id: `out/${n}`, part: 'evenings', does: 'An evening out with a friend', words: [120, 380], choice: true })),
    ...numbered(COUNTS.seasons, (n): Beat => ({ id: `season/${n}`, part: 'calendar', does: 'One small scene that could only happen in this season', words: [60, 220] })),
    { id: 'birthday', part: 'calendar', does: 'Her birthday, and the people who came', words: [100, 300] },
    { id: 'late-birthday', part: 'calendar', does: 'You missed it, and she kept you some', words: [70, 200], choice: true },
    { id: `festival/${FESTIVAL[game]}`, part: 'calendar', does: "The year's biggest day, with a friend", words: [140, 400] },
    { id: 'perk/friend', part: 'perks', does: 'She covers you, in her own words', words: [4, 22] },
    { id: 'perk/trusted', part: 'perks', does: 'She hands on a turn, or takes one', words: [4, 22] },
    { id: 'ending', part: 'ending', does: 'What the two of you started has room in it for everybody', words: [280, 680], choice: true },
    ...numbered(2, (n): Beat => ({ id: `after/${n}`, part: 'ending', does: 'Life goes on, and it is good', words: [60, 220] })),
  ]
}
