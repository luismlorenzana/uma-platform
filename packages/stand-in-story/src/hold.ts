import type { Hold } from './contracts.ts'

/** Who has no romance in the new editions: anyone who is a school student, a child or a teenager in the game she comes from, or
 *  who is drawn as one. An age written in our own text doesn't change that. When it's unclear, she's held.
 *
 *  This is the one list. The engine, Life and the art read it from the pack. Everyone on it shares the openings and battle lines,
 *  which carry no romance, and then has the friendship road, `roads/<game>/friends`. */
const SCHOOL = 'A school student in her source game'
const YOUNG = 'A child or a teenager in her source game, or drawn as one'
const UNCLEAR = 'Her age in her source game is unclear, or she is drawn young'
const UNKNOWN = 'Not known well enough to clear'

const HELD: Record<string, string> = {
  // The first ten.
  'hi3-cosmic-expression': YOUNG, 'pc-105901': YOUNG, 'pc-100201': SCHOOL, 'gbf-kaguya': YOUNG, 'pc-106401': YOUNG,
  'pc-106101': YOUNG, 'pc-104401': YOUNG, 'pc-107001': YOUNG, 'pc-106001': SCHOOL, 'gbf-djeeta': YOUNG,
  // The whole racing cast: they're pupils at one academy.
  1004: SCHOOL, 1020: SCHOOL, 1026: SCHOOL, 1031: SCHOOL, 1057: SCHOOL, 1067: SCHOOL, 1068: SCHOOL, 1069: SCHOOL,
  1071: SCHOOL, 1075: SCHOOL, 1076: SCHOOL, 1078: SCHOOL, 1086: SCHOOL, 1090: SCHOOL, 1106: SCHOOL, 1110: SCHOOL,
  1111: SCHOOL, 1112: SCHOOL, 1113: SCHOOL, 1114: SCHOOL, 1115: SCHOOL, 1116: SCHOOL, 1117: SCHOOL, 1118: SCHOOL,
  1129: SCHOOL, 1130: SCHOOL, 1134: SCHOOL, 1137: SCHOOL, 1141: SCHOOL, 1143: SCHOOL, 1144: SCHOOL, 1149: SCHOOL,
  'hi3-fenghuang-of-vicissitude': SCHOOL, 'hi3-valkyrie-quicksand': UNKNOWN,
  'al-amity': UNKNOWN, 'al-bogatyr': UNKNOWN, 'al-chien-wu': UNKNOWN, 'al-franklin': UNKNOWN, 'al-i-404': UNCLEAR, 'al-takahashi': UNKNOWN,
  'ww-1105': UNCLEAR, 'ww-1109': UNKNOWN, 'ww-1110': UNKNOWN, 'ww-1209': UNCLEAR, 'ww-1210': SCHOOL, 'ww-1211': UNCLEAR,
  'ww-1307': YOUNG, 'ww-1311': UNKNOWN, 'ww-1312': UNKNOWN, 'ww-1402': UNCLEAR, 'ww-1405': UNCLEAR, 'ww-1409': YOUNG,
  'ww-1412': SCHOOL, 'ww-1413': UNKNOWN, 'ww-1506': YOUNG, 'ww-1509': SCHOOL, 'ww-1602': YOUNG,
  'zzz-1191': SCHOOL, 'zzz-1301': UNCLEAR, 'zzz-1331': UNCLEAR, 'zzz-1401': YOUNG, 'zzz-1411': YOUNG, 'zzz-1451': UNCLEAR,
  'zzz-1461': YOUNG, 'zzz-1501': UNCLEAR, 'zzz-1521': UNKNOWN, 'zzz-1541': UNKNOWN, 'zzz-1561': UNKNOWN, 'zzz-1581': UNKNOWN,
  'zzz-1621': UNKNOWN, 'zzz-1641': UNKNOWN,
  'gi-10000002': YOUNG, 'gi-10000014': YOUNG, 'gi-10000042': YOUNG, 'gi-10000048': YOUNG, 'gi-10000049': UNCLEAR, 'gi-10000054': YOUNG,
  'gi-10000067': YOUNG, 'gi-10000070': YOUNG, 'gi-10000074': SCHOOL, 'gi-10000076': YOUNG, 'gi-10000089': YOUNG, 'gi-10000102': YOUNG,
  'gi-10000107': UNCLEAR, 'gi-10000108': YOUNG, 'gi-10000109': UNCLEAR, 'gi-10000116': UNCLEAR, 'gi-10000126': UNKNOWN,
  'gi-10000130': UNKNOWN, 'gi-10000140': UNKNOWN, 'gi-10000150': UNKNOWN,
  'hsr-1001': YOUNG, 'hsr-1006': YOUNG, 'hsr-1009': UNCLEAR, 'hsr-1210': UNCLEAR, 'hsr-1214': YOUNG, 'hsr-1215': YOUNG, 'hsr-1221': YOUNG,
  'hsr-1306': YOUNG, 'hsr-1317': YOUNG, 'hsr-1407': UNCLEAR, 'hsr-1409': YOUNG, 'hsr-1412': YOUNG, 'hsr-1415': YOUNG, 'hsr-1501': YOUNG,
  'hsr-1502': UNKNOWN, 'hsr-1503': UNKNOWN,
  'gbf-ami': UNKNOWN, 'gbf-berceau': UNKNOWN, 'gbf-cupitan': UNCLEAR, 'gbf-notus': UNKNOWN, 'gbf-payila': UNCLEAR, 'gbf-skuld': UNCLEAR,
  'gbf-sui': UNKNOWN, 'gbf-yggdrasil': UNCLEAR,
  'ak-char-195-glassb': SCHOOL, 'ak-char-204-platnm': YOUNG, 'ak-char-263-skadi': UNCLEAR, 'ak-char-4055-bgsnow': UNCLEAR,
  'ak-char-4082-qiubai': UNCLEAR, 'ak-char-4179-monstr': YOUNG, 'ak-endfield-laevatain': UNCLEAR,
}

/** Judged, and clearly a grown woman in her source game, in how she's written and how she's drawn. Someone who's in neither list
 *  hasn't been judged, and no pack is built with her in it. */
export const CLEARED: readonly string[] = [
  'hi3-mad-pleasure-shadowbringer',
  'al-arkhangelsk', 'al-bois-belleau', 'al-brennus', 'al-brunhilde', 'al-chkalov', 'al-clemenceau', 'al-constellation', 'al-ganj-i-sawai',
  'al-gascogne', 'al-giuseppe-garibaldi', 'al-hindenburg', 'al-lexington-ii', 'al-richelieu', 'al-sevastopol', 'al-unzen',
  'ww-1107', 'ww-1205', 'ww-1208', 'ww-1306', 'ww-1505', 'ww-1507', 'ww-1601', 'ww-1603', 'ww-1607',
  'zzz-1031', 'zzz-1071', 'zzz-1091', 'zzz-1171', 'zzz-1211', 'zzz-1221', 'zzz-1261', 'zzz-1311', 'zzz-1371',
  'gi-10000052', 'gi-10000056', 'gi-10000058', 'gi-10000060', 'gi-10000063', 'gi-10000091', 'gi-10000094', 'gi-10000096', 'gi-10000098',
  'gi-10000103', 'gi-10000106', 'gi-10000114', 'gi-10000119', 'gi-10000122', 'gi-10000131',
  'hsr-1003', 'hsr-1005', 'hsr-1103', 'hsr-1105', 'hsr-1112', 'hsr-1207', 'hsr-1212', 'hsr-1307', 'hsr-1308', 'hsr-1309', 'hsr-1314', 'hsr-1402',
  'gbf-alexiel', 'gbf-europa', 'gbf-gabriel', 'gbf-heles',
  'ak-char-003-kalts', 'ak-char-010-chen',
  'pc-107101',
]

export const HOLD: Hold = {
  heroines: Object.keys(HELD),
  cleared: [...CLEARED],
  serves: ['opening-1', 'opening-2', 'gathering', 'battle/*'],
  why: 'A student, a child or a teenager in her source game, or drawn as one, so she is a friend and never more.',
}
/** Why she's held, for a person who asks. */
export const whyHeld = (heroine: string): string | undefined => HELD[heroine]
/** Whether anybody has judged her. */
export const isJudged = (heroine: string): boolean => heroine in HELD || CLEARED.includes(heroine)

/** A piece about courting, dating or being together. A held woman has none, and is never a friend in the background of one. */
export const isRomance = (piece: string): boolean => /^(courtship|true-love)$|^date\/|\/(dating|true-love)(\/|$)/.test(piece)

/** Whether her road is the friendship road. */
export const isFriend = (heroine: string, hold: Hold = HOLD): boolean => hold.heroines.includes(heroine)
export const isHeld = (heroine: string, piece: string, hold: Hold = HOLD): boolean =>
  isFriend(heroine, hold) && !hold.serves.some((name) => name === piece || (name.endsWith('/*') && piece.startsWith(name.slice(0, -1))))
