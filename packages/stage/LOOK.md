# Look scene catalogue v1

The gallery and Platform Look menu use the same `src/look/designs.json` catalogue. Each key is a stable scene id. Open `?scene=path` in the local reviewer to use the forest path. The menu and loader discover titles from the catalogue. A design supplies its own lighting, grade, three camera families and placements. The packed index may provide cast positions under the same key. A layout without cast runs with the kit alone.

## Add a layout

1. Copy one entry in the catalogue, give it a short lowercase id, and change the title. Choose `outdoors` for terrain or `room` for a cutaway interior. Existing components supply grass, atmosphere, fire, furniture, signs, cutaway walls and static batching.
2. Use metres, +Y up, and yaw in radians. Floor rectangles are [piece, centre X, centre Z, columns, rows, height] on a two-metre pitch. Props are [piece, X, Y, Z, yaw, scale]. Outdoor pieces are at ground level. Each wall has rows of kit names with its start, step, turn and inside facing. Camera targets are XYZ and camera angles are degrees.
3. Check the kit list, then run the stage tests. The catalogue test checks explicit piece names. The loader checks placement sizes, counts, coordinates, cameras and wall runs. A missing piece fails at the kit boundary. Adding a layout that uses existing components requires only JSON.
4. Inspect front, tactics and high views. In the local panel **Save preset and measures** stores light, grade, camera, switches, measures and estimates in this browser (20 per scene). Outside-range rows name the measures to inspect. A missing comparison set is reported separately. Apply a saved preset to restore it. Only numeric settings and results are stored. Use the tier run in Look for sustained performance.

## Kit builds and pins

The default `pnpm look:pack` uses the existing kit and cast. For a separate CC0 build, put a recipe under the ignored look authoring directory in `recipes/forest.json`, set `LOOK_RECIPE=forest` for the command, then unset it. An example:

```json
{ "version": 1, "id": "forest", "pieces": { "nature": ["Pine_1", "Pine_2"] } }
```

The example illustrates selection only. A complete scene needs every piece it requests, including generated groves and house components. The two approved source folders are fixed. The recipe lists basenames and writes a separate, cast-free pack to `packs/forest/`. The v2 manifest records measurements, roles, links and source licences. Content-addressed files remain available for existing pins.

Consumers can pass `pin: { kit, manifest }` to `LookStage`. Use the full SHA-256 values of the GLB and its v2 manifest from the reviewed index. The asset provider must serve both paths. The stage verifies the release identity, byte counts, hashes, and the manifest's binding to the GLB before decoding it. The local reviewer may still use a legacy unpinned pack.

## Acceptance

Run the same cast, camera, time, tier and kit on each side of a change. Record the kit and total first load, calls, triangles, estimated GPU memory and frame times. Keep the device targets at 15 MiB first load, 400 MB GPU and 29 or more frames in at least 95% of full seconds. A local frame sample is a spot check. The phone run uses ten minutes on High followed by three minutes on each lower tier. Check reference ranges and representative frames with the approved pack before signing off.
