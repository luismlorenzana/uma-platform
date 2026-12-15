# Author ten Farm outfit-date splashes

1. Resolve the character and use her selected fresh approved full-body base for the slot in [scene-set.json](scene-set.json). Mark the exact approved base manifest row with `wardrobeRevision: "farm-outfit-dates-v1"`. Use her expression reference to guide acting.
2. Agree on the date variant, activity, venue, time and story cue. Compose one 16:9 landscape painting across the scene's key beats. For the Kimono confession, stage the question and Yes around the same image. Reference scenes can supply composition ideas. Use fresh generation with the exact selected base.
3. Save the original PNG, exact prompt and generation record under `<slot>/<vNNN>/` using `image.png`, `prompt.txt` and `generation.json`. The record names the output SHA-256 and actual reference paths and hashes. Give the matching fresh full-body PNG the role `fresh-outfit-base`. Use paths under standard `content/`.
4. Set the slot's `selected` entry in `study.json` with `revision`, `width`, `height`, `sha256` and `sourceBaseSha256`. After owner review, record `approval` with `status: "approved"`, `by: "owner"`, `on`, `imageSha256` and `basis`. Select the version the owner actually reviewed.
5. Run `pnpm study check <character-key> --approved` on a complete set. Promote the exact approved art with `id: "date-look-<outfit>"`, `outfit`, `sourceBaseSha256` and the splash's exact image approval into the standard album manifest. Keep only one selected row per outfit. Record the story cue with the date variant for game integration.

Keep past versions for reference and published editions. The numbered night and duo collections use their existing reviews and delivery paths.
