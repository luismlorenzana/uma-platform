import type { HeroineId, Tier } from '@luismlorenzana/uma-engine'

/**
 * Who is a friend here, and never more (UC68): anyone who's a school student, a child or a teenager in the game she comes from,
 * or drawn as one, and anyone it isn't clear for. She can be met, become a friend, reach Trusted and have an ending. She's never
 * courted, dated or asked out, whatever a pack, a scene or a save says.
 *
 * The program's list is the stand-in story's `src/hold.ts`, which reaches the games in the pack. Life keeps its own copy, so a
 * pack without the list changes nothing, and a test checks that nobody on that one is missing from this one.
 */
export const HELD: ReadonlySet<HeroineId> = new Set([
  '1004', '1020', '1026', '1031', '1057', '1067', '1068', '1069', '1071', '1075', '1076', '1078', '1086', '1090', '1106', '1110', '1111', '1112',
  '1113', '1114', '1115', '1116', '1117', '1118', '1129', '1130', '1134', '1137', '1141', '1143', '1144', '1149', 'ak-char-195-glassb',
  'ak-char-204-platnm', 'ak-char-263-skadi', 'ak-char-4055-bgsnow', 'ak-char-4082-qiubai', 'ak-char-4179-monstr', 'ak-endfield-laevatain',
  'al-amity', 'al-bogatyr', 'al-chien-wu', 'al-franklin', 'al-i-404', 'al-takahashi', 'gbf-ami', 'gbf-berceau', 'gbf-cupitan', 'gbf-djeeta',
  'gbf-kaguya', 'gbf-notus', 'gbf-payila', 'gbf-skuld', 'gbf-sui', 'gbf-yggdrasil', 'gi-10000002', 'gi-10000014', 'gi-10000042', 'gi-10000048',
  'gi-10000049', 'gi-10000054', 'gi-10000067', 'gi-10000070', 'gi-10000074', 'gi-10000076', 'gi-10000089', 'gi-10000102', 'gi-10000107',
  'gi-10000108', 'gi-10000109', 'gi-10000116', 'gi-10000126', 'gi-10000130', 'gi-10000140', 'gi-10000150', 'hi3-cosmic-expression',
  'hi3-fenghuang-of-vicissitude', 'hi3-valkyrie-quicksand', 'hsr-1001', 'hsr-1006', 'hsr-1009', 'hsr-1210', 'hsr-1214', 'hsr-1215', 'hsr-1221',
  'hsr-1306', 'hsr-1317', 'hsr-1407', 'hsr-1409', 'hsr-1412', 'hsr-1415', 'hsr-1501', 'hsr-1502', 'hsr-1503', 'pc-100201', 'pc-104401', 'pc-105901',
  'pc-106001', 'pc-106101', 'pc-106401', 'pc-107001', 'ww-1105', 'ww-1109', 'ww-1110', 'ww-1209', 'ww-1210', 'ww-1211', 'ww-1307', 'ww-1311',
  'ww-1312', 'ww-1402', 'ww-1405', 'ww-1409', 'ww-1412', 'ww-1413', 'ww-1506', 'ww-1509', 'ww-1602', 'zzz-1191', 'zzz-1301', 'zzz-1331', 'zzz-1401',
  'zzz-1411', 'zzz-1451', 'zzz-1461', 'zzz-1501', 'zzz-1521', 'zzz-1541', 'zzz-1561', 'zzz-1581', 'zzz-1621', 'zzz-1641',
])
/** As far as a friendship goes. */
export const HELD_TIER: Tier = 'trusted'
export const isHeld = (cast: Readonly<Record<HeroineId, { held?: true }>>, heroine: HeroineId): boolean => HELD.has(heroine) || !!cast[heroine]?.held
