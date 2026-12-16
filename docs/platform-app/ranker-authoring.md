# Ranker handoff for Art and Story

- **AP156.** Cyberpunk Parties contains 40 rows, in four waves of ten. Each row has one seat from each of the five franchise boards. The target is eight parties in each home system.
- **AP157.** The private Ranker plan publishes all Tier 1–4 placements in `rankerCanon.officialRoster` and the directed links in `rankerCanon.relationshipMap.links`. Cyberpunk's writing order, home systems, leaders, identity and rank references, and relationships between party members are in `partyCasts.cyberpunk`.
- **AP158.** Art and Story use revisioned local handoffs built from the same plan. Follow `current.json` to the matching `roster.json`, `relationships.json`, board and tier lists, and the Cyberpunk cast and wave folders.

| Consumer | Entry point |
|---|---|
| Art Authoring | `content/<universe>/roster/cast/ranker-handoff/current.json` for Farm, Cyberpunk and Quest |
| Story Authoring | `content/ranker-handoff/current.json` |
| Other consumers | `uma-platform/content/authoring/ranker/plan.json` |

Each installed Art index keeps a single source album for an actor. The new handoff's `boards/<board>/tier-<number>.json` links to that album under the universe's `roster/` directory. The Cyberpunk and Story handoffs also have `parties/wave-01/party-01.json` through Wave 4, with party members joined to the roster by stable actor ID. This gives the board, wave, and party views a common reference to the same art and story identities.

From the shared Platform checkout, pull the current plan with `pnpm ranker:pull`. Run `pnpm ranker:authoring` in Platform to refresh the franchise boards in the installed Art album indexes and write both handoffs. The refresh uses each universe's existing source albums and carries their recorded folder and key into the current board and tier. Legacy role albums keep their own records. Pass `--workspace` if the repositories are elsewhere. The command supports `--dry-run` and `--plan` for checking a specific export. Files with real names, ranks and art references belong under ignored content.
