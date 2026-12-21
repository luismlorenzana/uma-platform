# Full-frame dialogue portraits

Use the `@luismlorenzana/uma-stage/dialogue` export. A game adapts its authenticated art catalog
into `DialoguePortraitOutfit` rows. A row names the Story release, exact native speaker, outfit and
consumer. Neutral and expression images use the same approved crop dimensions. Descriptors carry
an immutable content path, SHA-256, byte length and width and height.

`createDialoguePortraitResolver` returns ordered expression, outfit Neutral and same-speaker
default Neutral choices in that exact release and consumer. Create the resolver once per verified
catalog and memoize choices for the active request. The game supplies an authenticated reader
that verifies the descriptor and caches immutable bytes by hash. Mount `FullFramePortrait` in the
game's fixed portrait box with the current line or replay cursor as its identity. Pass at most one
known upcoming frame. Skip the component for narration or silent lines.

The presenter displays the authored rectangle with its original aspect ratio and validates decoded
dimensions. It revokes superseded image URLs, ignores stale reads and falls back to the native
label or stand-in when each approved frame is absent. The game retains its scene, choice and save
state. Walking remains in uma-stage character playback with native placement supplied separately.

Farm, Quest and Cyberpunk validate the contract with invented speakers, independently scoped
releases, a missing expression and a stale response. Game adapters own their own paths, catalog
approval and offline read policy.
