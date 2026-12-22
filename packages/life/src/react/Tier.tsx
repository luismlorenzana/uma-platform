import { perkPiece, say as fill, TIERS, type PerkName, type Tier } from '@luismlorenzana/uma-engine'
import { Picture, useNext, useWords, type EarnedProps } from '@luismlorenzana/uma-engine/react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { COURTSHIP_LIMIT, hasTier, isCourtshipRestricted, type LifeState } from '../index.js'
import { asFriends, onAir, say, wordsOf } from '../words/index.js'
import { Said } from './bits.js'
import { useMoments } from './sound.js'

const PERK: Partial<Record<Tier, PerkName>> = { friend: 'friend', trusted: 'trusted', dating: 'dating', 'true-love': 'trueLove' }

/**
 * The biggest moment in the bond half (definition, "How it feels in the hand"): light pours into her frame, the next mark sets,
 * and she says what it means in a fight, in her own words. It has to read in silence (P273). A tap anywhere goes on.
 */
export default function TierMoment({ heroine, tier, onDone }: EarnedProps) {
  const { config, person, library, state, save } = useNext(), life = state<LifeState>('life'), moment = useMoments(), her = person(heroine), name = her?.short ?? her?.name ?? 'Her', filled = useWords(heroine)
  // Only show tiers through Trusted when courtship content is unavailable (UC68).
  const friend = isCourtshipRestricted(life?.cast ?? {}, heroine) || library.restrictsCourtship(heroine), marks = friend ? TIERS.slice(0, TIERS.indexOf(COURTSHIP_LIMIT) + 1) : TIERS
  const words = useMemo(() => { const own = wordsOf(config.game), said = config.game === 'cyberpunk' && !life?.bonds[heroine]?.aboard ? onAir(own) : own; return friend ? asFriends(said) : said }, [config.game, friend, life, heroine])
  const perk = PERK[tier], [line, setLine] = useState('')
  useEffect(() => {
    let here = true
    if (perk) void library.find(perkPiece(heroine, perk), 'line').then((piece) => { if (here && piece) setLine(piece.data.line) }, () => undefined)
    return () => { here = false }
  }, [library, heroine, perk])
  useEffect(() => { moment('tier') }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once, as it opens
  const now = words.tier[tier], player = save?.player
  return (
    <button type="button" className="ul-tier" data-tier={tier} autoFocus onClick={onDone} aria-label={`${name}: ${config.words.tiers[tier]}. Go on`}>
      <i className="ul-tier-rays" aria-hidden /><i className="ul-tier-shade" aria-hidden />
      <span className="ul-tier-frame">
        <Picture slot={{ kind: 'portrait', subject: heroine, mood: hasTier(tier, 'dating') ? 'tender' : 'happy' }} className="ul-tier-her" />
        <span className="ul-tier-marks" aria-hidden>{marks.map((t, i) => <i key={t} data-on={hasTier(tier, t) || undefined} data-new={t === tier || undefined} style={{ '--n': i } as CSSProperties} />)}</span>
      </span>
      <span className="ul-tier-text"><small>{name}</small><b>{config.words.tiers[tier]}</b>
        {line && player && <em><Said>{`“${fill(line, player, filled)}”`}</Said></em>}
        <span className="ul-tier-means">{now.battle && <><i>In a fight</i><span><Said>{say(now.battle, { bar: words.bar })}</Said></span></>}<i>With you</i><span><Said>{now.you}</Said></span></span>
        <span className="ul-go">Go on</span></span>
    </button>
  )
}
