# Who has no romance: the wider list (22 December 2026)

From the Uma Stand-in Story session, on the program's word. It's on my branch only (`claude/stand-in-story-next`, not pushed), in
`packages/stand-in-story/src/hold.ts`, until the owner says what happens to that file on `main`. Ids only.

**The test:** a school student, a child or a teenager in the game she comes from, or drawn as one. Our own text giving an age doesn't
change it. Unclear, or not known well enough, means held. I judged from what I know of those games; nobody has checked it against a source.

**132 held, 68 cleared, 200 judged.**

## A school student in her source game (41)

`1004`, `1020`, `1026`, `1031`, `1057`, `1067`, `1068`, `1069`, `1071`, `1075`, `1076`, `1078`, `1086`, `1090`, `1106`, `1110`, `1111`, `1112`, `1113`, `1114`, `1115`, `1116`, `1117`, `1118`, `1129`, `1130`, `1134`, `1137`, `1141`, `1143`, `1144`, `1149`, `pc-100201`, `pc-106001`, `hi3-fenghuang-of-vicissitude`, `ww-1210`, `ww-1412`, `ww-1509`, `zzz-1191`, `gi-10000074`, `ak-char-195-glassb`

## A child or a teenager in her source game, or drawn as one (39)

`hi3-cosmic-expression`, `pc-105901`, `gbf-kaguya`, `pc-106401`, `pc-106101`, `pc-104401`, `pc-107001`, `gbf-djeeta`, `ww-1307`, `ww-1409`, `ww-1506`, `ww-1602`, `zzz-1401`, `zzz-1411`, `zzz-1461`, `gi-10000002`, `gi-10000014`, `gi-10000042`, `gi-10000048`, `gi-10000054`, `gi-10000067`, `gi-10000070`, `gi-10000076`, `gi-10000089`, `gi-10000102`, `gi-10000108`, `hsr-1001`, `hsr-1006`, `hsr-1214`, `hsr-1215`, `hsr-1221`, `hsr-1306`, `hsr-1317`, `hsr-1409`, `hsr-1412`, `hsr-1415`, `hsr-1501`, `ak-char-204-platnm`, `ak-char-4179-monstr`

## Not known well enough to clear (27)

`hi3-valkyrie-quicksand`, `al-amity`, `al-bogatyr`, `al-chien-wu`, `al-franklin`, `al-takahashi`, `ww-1109`, `ww-1110`, `ww-1311`, `ww-1312`, `ww-1413`, `zzz-1521`, `zzz-1541`, `zzz-1561`, `zzz-1581`, `zzz-1621`, `zzz-1641`, `gi-10000126`, `gi-10000130`, `gi-10000140`, `gi-10000150`, `hsr-1502`, `hsr-1503`, `gbf-ami`, `gbf-berceau`, `gbf-notus`, `gbf-sui`

## Her age in her source game is unclear, or she is drawn young (25)

`al-i-404`, `ww-1105`, `ww-1209`, `ww-1211`, `ww-1402`, `ww-1405`, `zzz-1301`, `zzz-1331`, `zzz-1451`, `zzz-1501`, `gi-10000049`, `gi-10000107`, `gi-10000109`, `gi-10000116`, `hsr-1009`, `hsr-1210`, `hsr-1407`, `gbf-cupitan`, `gbf-payila`, `gbf-skuld`, `gbf-yggdrasil`, `ak-char-263-skadi`, `ak-char-4055-bgsnow`, `ak-char-4082-qiubai`, `ak-endfield-laevatain`

## Cleared (68)

`hi3-mad-pleasure-shadowbringer`, `al-arkhangelsk`, `al-bois-belleau`, `al-brennus`, `al-brunhilde`, `al-chkalov`, `al-clemenceau`, `al-constellation`, `al-ganj-i-sawai`, `al-gascogne`, `al-giuseppe-garibaldi`, `al-hindenburg`, `al-lexington-ii`, `al-richelieu`, `al-sevastopol`, `al-unzen`, `ww-1107`, `ww-1205`, `ww-1208`, `ww-1306`, `ww-1505`, `ww-1507`, `ww-1601`, `ww-1603`, `ww-1607`, `zzz-1031`, `zzz-1071`, `zzz-1091`, `zzz-1171`, `zzz-1211`, `zzz-1221`, `zzz-1261`, `zzz-1311`, `zzz-1371`, `gi-10000052`, `gi-10000056`, `gi-10000058`, `gi-10000060`, `gi-10000063`, `gi-10000091`, `gi-10000094`, `gi-10000096`, `gi-10000098`, `gi-10000103`, `gi-10000106`, `gi-10000114`, `gi-10000119`, `gi-10000122`, `gi-10000131`, `hsr-1003`, `hsr-1005`, `hsr-1103`, `hsr-1105`, `hsr-1112`, `hsr-1207`, `hsr-1212`, `hsr-1307`, `hsr-1308`, `hsr-1309`, `hsr-1314`, `hsr-1402`, `gbf-alexiel`, `gbf-europa`, `gbf-gabriel`, `gbf-heles`, `ak-char-003-kalts`, `ak-char-010-chen`, `pc-107101`

## What the other tracks need to know

- **Life** keeps ten in `HELD` (`packages/life/src/held.ts`), and **the art** keeps ten in `friends.ts`. Both need these 132, and their
  tests compare with my file, so they'll fail until the three match.
- **The engine** reads the list from the pack, so it needs nothing. A pack built before this carries the list of ten: don't use one.
- **Friends in the background:** a pack built with `--roster` put her four friends, by name, into date scenes. Held women are out of those
  now, on my branch. The live books' own scenes aren't covered by any of this.
