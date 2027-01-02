---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Visual source index

[Editing matrix](visual-editing.md) · [World catalogue](visual-worlds.md) · [Actor and event paths](visual-motion.md) · [Survey method](../design/visual-authoring.md#what-was-checked)

[Media](#media) · [Rendering](#rendering) · [World plans](#world-plans) · [Expeditions](#expeditions) · [Combat and clocks](#combat-and-clocks) · [Interface](#interface)

Use Find for a filename, prop, effect or region. Follow its link and search for the listed names. This is a snapshot of internal builders and tables as well as exported functions. The [generated source map](source-map.md) tracks imports, exports and tests separately. Proximity to rendering does not imply a visual control. For example, an encounter timer can decide damage.

## Media

These are the 186 paths in the [review inventory](../../tools/asset-rights.json). The 61 game and launcher paths include two aliases. The 125 showcase files have no game import path. Counts are by path, including repeated content.

### public/assets (44)

**webp (26)** [atlas](../../public/assets/atlas.webp) · [cobblestone_floor_08_diff_512](../../public/assets/cobblestone_floor_08_diff_512.webp) · [cobblestone_floor_08_nor_gl_512](../../public/assets/cobblestone_floor_08_nor_gl_512.webp) · [crowns](../../public/assets/crowns.webp) · [dusk](../../public/assets/dusk.webp) · [dwarf-faces](../../public/assets/dwarf-faces.webp) · [eirn](../../public/assets/eirn.webp) · [elf-graphite](../../public/assets/elf-graphite.webp) · [far-shores](../../public/assets/far-shores.webp) · [forest_ground_04_diff_512](../../public/assets/forest_ground_04_diff_512.webp) · [forest_ground_04_nor_gl_512](../../public/assets/forest_ground_04_nor_gl_512.webp) · [frontiers](../../public/assets/frontiers.webp) · [horizon](../../public/assets/horizon.webp) · [hunts](../../public/assets/hunts.webp) · [keepers](../../public/assets/keepers.webp) · [meridian](../../public/assets/meridian.webp) · [oaths](../../public/assets/oaths.webp) · [relics](../../public/assets/relics.webp) · [rock_wall_08_diff_512](../../public/assets/rock_wall_08_diff_512.webp) · [rock_wall_08_nor_gl_512](../../public/assets/rock_wall_08_nor_gl_512.webp) · [sentries](../../public/assets/sentries.webp) · [veil](../../public/assets/veil.webp) · [velthrain](../../public/assets/velthrain.webp) · [visages](../../public/assets/visages.webp) · [wood_planks_diff_512](../../public/assets/wood_planks_diff_512.webp) · [wood_planks_nor_gl_512](../../public/assets/wood_planks_nor_gl_512.webp)

**jpg (18)** [clay_plaster_diff_1k](../../public/assets/clay_plaster_diff_1k.jpg) · [clay_plaster_nor_gl_1k](../../public/assets/clay_plaster_nor_gl_1k.jpg) · [cobblestone_floor_08_diff_1k](../../public/assets/cobblestone_floor_08_diff_1k.jpg) · [cobblestone_floor_08_nor_gl_1k](../../public/assets/cobblestone_floor_08_nor_gl_1k.jpg) · [fabric_pattern_05_nor_gl_1k](../../public/assets/fabric_pattern_05_nor_gl_1k.jpg) · [forest_ground_04_diff_1k](../../public/assets/forest_ground_04_diff_1k.jpg) · [forest_ground_04_nor_gl_1k](../../public/assets/forest_ground_04_nor_gl_1k.jpg) · [grey_roof_tiles_diff_1k](../../public/assets/grey_roof_tiles_diff_1k.jpg) · [grey_roof_tiles_nor_gl_1k](../../public/assets/grey_roof_tiles_nor_gl_1k.jpg) · [marble_tiles_diff_1k](../../public/assets/marble_tiles_diff_1k.jpg) · [marble_tiles_nor_gl_1k](../../public/assets/marble_tiles_nor_gl_1k.jpg) · [rift-0](../../public/assets/rift-0.jpg) · [rift-1](../../public/assets/rift-1.jpg) · [rift-2](../../public/assets/rift-2.jpg) · [rock_wall_08_diff_1k](../../public/assets/rock_wall_08_diff_1k.jpg) · [rock_wall_08_nor_gl_1k](../../public/assets/rock_wall_08_nor_gl_1k.jpg) · [wood_planks_diff_1k](../../public/assets/wood_planks_diff_1k.jpg) · [wood_planks_nor_gl_1k](../../public/assets/wood_planks_nor_gl_1k.jpg)

### public (4)

**png (3)** [crest-180](../../public/crest-180.png) · [crest-192](../../public/crest-192.png) · [crest-512](../../public/crest-512.png)

**svg (1)** [crest](../../public/crest.svg)

### src/portraits (6)

**webp (6)** [dwarf-man](../../src/portraits/dwarf-man.webp) · [dwarf-woman](../../src/portraits/dwarf-woman.webp) · [elf-man](../../src/portraits/elf-man.webp) · [elf-woman](../../src/portraits/elf-woman.webp) · [man](../../src/portraits/man.webp) · [woman](../../src/portraits/woman.webp)

### src/expeditions/dhoram (1)

**glb (1)** [prism-collar](../../src/expeditions/dhoram/prism-collar.glb)

### mobile/icons (4)

**png (4)** [crest-1024](../../mobile/icons/crest-1024.png) · [crest-180](../../mobile/icons/crest-180.png) · [crest-192](../../mobile/icons/crest-192.png) · [crest-512](../../mobile/icons/crest-512.png)

### mobile/ios/Assets.xcassets/AppIcon.appiconset (1)

**png (1)** [icon](../../mobile/ios/Assets.xcassets/AppIcon.appiconset/icon.png)

### mobile/ios/Assets.xcassets/Crest.imageset (1)

**png (1)** [logo](../../mobile/ios/Assets.xcassets/Crest.imageset/logo.png)

### previews (125)

**jpg (116)** [age-moon](../../previews/age-moon.jpg) · [armor-study](../../previews/armor-study.jpg) · [ashen-guard](../../previews/ashen-guard.jpg) · [avara-armor](../../previews/avara-armor.jpg) · [avara-basilica](../../previews/avara-basilica.jpg) · [avara-cast](../../previews/avara-cast.jpg) · [avara-combat](../../previews/avara-combat.jpg) · [avara-flight](../../previews/avara-flight.jpg) · [avara-gaol](../../previews/avara-gaol.jpg) · [avara-kestrel](../../previews/avara-kestrel.jpg) · [avara-steppe](../../previews/avara-steppe.jpg) · [avara-tarnholt](../../previews/avara-tarnholt.jpg) · [cinder-ring](../../previews/cinder-ring.jpg) · [dhoram-armor](../../previews/dhoram-armor.jpg) · [dhoram-bridge](../../previews/dhoram-bridge.jpg) · [dhoram-cast](../../previews/dhoram-cast.jpg) · [dhoram-choir](../../previews/dhoram-choir.jpg) · [dhoram-combat](../../previews/dhoram-combat.jpg) · [dhoram-crucible](../../previews/dhoram-crucible.jpg) · [dhoram-garn](../../previews/dhoram-garn.jpg) · [dhoram-karstwatch](../../previews/dhoram-karstwatch.jpg) · [drowned-horizon](../../previews/drowned-horizon.jpg) · [eclipse-river](../../previews/eclipse-river.jpg) · [eirn-blessing](../../previews/eirn-blessing.jpg) · [eirn-bride](../../previews/eirn-bride.jpg) · [eirn-court](../../previews/eirn-court.jpg) · [eirn-crew](../../previews/eirn-crew.jpg) · [eirn-dock](../../previews/eirn-dock.jpg) · [eirn-journal](../../previews/eirn-journal.jpg) · [eirn-mages](../../previews/eirn-mages.jpg) · [eirn-ship](../../previews/eirn-ship.jpg) · [eirn-vessa](../../previews/eirn-vessa.jpg) · [heavens-armor](../../previews/heavens-armor.jpg) · [heavens-avara](../../previews/heavens-avara.jpg) · [heavens-cast](../../previews/heavens-cast.jpg) · [heavens-clouds](../../previews/heavens-clouds.jpg) · [heavens-combat](../../previews/heavens-combat.jpg) · [heavens-dawn](../../previews/heavens-dawn.jpg) · [heavens-eclipse](../../previews/heavens-eclipse.jpg) · [heavens-night](../../previews/heavens-night.jpg) · [heavens-vale](../../previews/heavens-vale.jpg) · [iron-armor](../../previews/iron-armor.jpg) · [iron-faces](../../previews/iron-faces.jpg) · [iron-vigil](../../previews/iron-vigil.jpg) · [iron-warband](../../previews/iron-warband.jpg) · [lethra-armor](../../previews/lethra-armor.jpg) · [lethra-cast](../../previews/lethra-cast.jpg) · [lethra-combat](../../previews/lethra-combat.jpg) · [lethra-crown](../../previews/lethra-crown.jpg) · [lethra-eclipse](../../previews/lethra-eclipse.jpg) · [lethra-halion](../../previews/lethra-halion.jpg) · [lethra-parallax](../../previews/lethra-parallax.jpg) · [lethra-stillglass](../../previews/lethra-stillglass.jpg) · [level-100](../../previews/level-100.jpg) · [long-roads-nave](../../previews/long-roads-nave.jpg) · [long-roads-vault](../../previews/long-roads-vault.jpg) · [long-roads-veyr](../../previews/long-roads-veyr.jpg) · [mireth-armor](../../previews/mireth-armor.jpg) · [mireth-canopy](../../previews/mireth-canopy.jpg) · [mireth-cast](../../previews/mireth-cast.jpg) · [mireth-combat](../../previews/mireth-combat.jpg) · [mireth-drowned](../../previews/mireth-drowned.jpg) · [mireth-grove](../../previews/mireth-grove.jpg) · [mireth-iverfen](../../previews/mireth-iverfen.jpg) · [mireth-nursery](../../previews/mireth-nursery.jpg) · [mireth-yewbridge](../../previews/mireth-yewbridge.jpg) · [norrveil-abbey](../../previews/norrveil-abbey.jpg) · [norrveil-armor](../../previews/norrveil-armor.jpg) · [norrveil-bosses](../../previews/norrveil-bosses.jpg) · [norrveil-fjord](../../previews/norrveil-fjord.jpg) · [norrveil-hushwater](../../previews/norrveil-hushwater.jpg) · [norrveil-mages](../../previews/norrveil-mages.jpg) · [norrveil-meridian](../../previews/norrveil-meridian.jpg) · [norrveil-organ](../../previews/norrveil-organ.jpg) · [norrveil-ship](../../previews/norrveil-ship.jpg) · [norrveil-skallvik](../../previews/norrveil-skallvik.jpg) · [orsava-armor](../../previews/orsava-armor.jpg) · [orsava-azra](../../previews/orsava-azra.jpg) · [orsava-bosses](../../previews/orsava-bosses.jpg) · [orsava-elves](../../previews/orsava-elves.jpg) · [orsava-hound](../../previews/orsava-hound.jpg) · [orsava-keepers](../../previews/orsava-keepers.jpg) · [orsava-kiln](../../previews/orsava-kiln.jpg) · [orsava-mages](../../previews/orsava-mages.jpg) · [orsava-market](../../previews/orsava-market.jpg) · [orsava-steps](../../previews/orsava-steps.jpg) · [orsava-veyra](../../previews/orsava-veyra.jpg) · [othrys-armor](../../previews/othrys-armor.jpg) · [othrys-axis](../../previews/othrys-axis.jpg) · [othrys-cast](../../previews/othrys-cast.jpg) · [othrys-chalkhaven](../../previews/othrys-chalkhaven.jpg) · [othrys-combat](../../previews/othrys-combat.jpg) · [othrys-forge](../../previews/othrys-forge.jpg) · [othrys-highlands](../../previews/othrys-highlands.jpg) · [othrys-redwatch](../../previews/othrys-redwatch.jpg) · [othrys-starfall](../../previews/othrys-starfall.jpg) · [rifts-lantern](../../previews/rifts-lantern.jpg) · [sea-chart](../../previews/sea-chart.jpg) · [selka-highweir](../../previews/selka-highweir.jpg) · [selka-mill](../../previews/selka-mill.jpg) · [selka-reedcross](../../previews/selka-reedcross.jpg) · [selka-sky](../../previews/selka-sky.jpg) · [selka-vault](../../previews/selka-vault.jpg) · [selka-water](../../previews/selka-water.jpg) · [shores-armor](../../previews/shores-armor.jpg) · [shores-atlas](../../previews/shores-atlas.jpg) · [shores-casting](../../previews/shores-casting.jpg) · [shores-mages](../../previews/shores-mages.jpg) · [shores-monsters](../../previews/shores-monsters.jpg) · [shores-rehearsal](../../previews/shores-rehearsal.jpg) · [underking](../../previews/underking.jpg) · [vale-codex](../../previews/vale-codex.jpg) · [veil-of-ashes](../../previews/veil-of-ashes.jpg) · [vesper](../../previews/vesper.jpg) · [warbands](../../previews/warbands.jpg) · [warden-armor](../../previews/warden-armor.jpg)

**mp4 (9)** [avara-journey](../../previews/avara-journey.mp4) · [avara-motion](../../previews/avara-motion.mp4) · [heavens-motion](../../previews/heavens-motion.mp4) · [heavens-sky](../../previews/heavens-sky.mp4) · [lethra-motion](../../previews/lethra-motion.mp4) · [mireth-journey](../../previews/mireth-journey.mp4) · [mireth-motion](../../previews/mireth-motion.mp4) · [othrys-journey](../../previews/othrys-journey.mp4) · [othrys-motion](../../previews/othrys-motion.mp4)

## Reading the source tables

The local 0.44 survey covers 433 files, including all JavaScript and CSS in these five trees and the main entry. Each row gives search terms. Long lists show a selection. CSS rows include sample selectors or animation names. **GPU** marks a literal shader hook or shader material reference in 52 files. Shared shader strings, uniforms and generated textures also live in helper modules without this marker. This count measures files. Compiled programs vary by runtime settings.

## Rendering

129 files · [Back to matrix](visual-editing.md)

### src/render

| Source | Search inside |
| --- | --- |
| [actor-visibility.js](../../src/render/actor-visibility.js) | `actorVisibility` `block` `update` `draw` |
| [adaptation.js](../../src/render/adaptation.js) | `steadyThirty` `qualityTask` `recoveryGate` `interrupt` `reset` `drop` `ready` |
| [camera.js](../../src/render/camera.js) | `relative` `cameraRig` `companionFade` `residentFade` `terrainAim` |
| [cinder-ring.js](../../src/render/cinder-ring.js) | `bays` `arch` `build` `cinderRing` `piece` `tile` |
| [conversation.js](../../src/render/conversation.js) | `lights` `schoolRig` `conversation` `warmStudio` `show` `resizeShadows` `displayActor` `update` |
| [daylight.js](../../src/render/daylight.js) **GPU** | `windowLight` `nightDome` `quad` `ray` |
| [frame-budget.js](../../src/render/frame-budget.js) | `shadowClock` `shadowSize` `lightingQuality` `worldShadowSize` `filmAllowed` `lightingChanged` `lightBudget` `sceneryQuality` `reducedActors` `compactActors` `initialZoom` `menuClock` `portraitBudget` `adaptiveBuffer` `quality` `sample` |
| [gpu-profile.js](../../src/render/gpu-profile.js) | `gpuProfile` `dispose` `begin` `end` |
| [ground-sampling.js](../../src/render/ground-sampling.js) | `actorDestination` |
| [ground-tiles.js](../../src/render/ground-tiles.js) | `commonTiles` `groundTiles` `start` `url` `surface` `ready` `warmGround` |
| [inspection.js](../../src/render/inspection.js) | `views` `inspectionGeometry` `retire` |
| [lens-clearance.js](../../src/render/lens-clearance.js) | `cell` `outerMargin` `cast` `lensClearance` `add` |
| [lightshafts.js](../../src/render/lightshafts.js) **GPU** | `shader` `buffer` `lightshafts` `beam` |
| [loading.js](../../src/render/loading.js) | `yieldTurn` `watchAssets` `shrinkTile` `textureJobs` `stagePrograms` `previewPrograms` `finishUploads` `drain` `scan` |
| [palette.js](../../src/render/palette.js) | `hueColors` `spellColors` `gearColors` `castLight` |
| [patina.js](../../src/render/patina.js) **GPU** | `texture` `patina` `weathering` `at` `noiseAt` |
| [portrait-uploads.js](../../src/render/portrait-uploads.js) | `afterPaint` `uploadPortrait` `active` |
| [presentation.js](../../src/render/presentation.js) | `present` `walkingFrame` |
| [probe.js](../../src/render/probe.js) | `reflectionProbe` |
| [realm.js](../../src/render/realm.js) **GPU** | `pattern` `glowMap` `landscape` `createRealm` `createRealmAsync` `realmSteps` `makeTile` `update` `section` `pillar` `debris` `arrival` |
| [shadow-programs.js](../../src/render/shadow-programs.js) | `prepareShadows` |
| [shadow-target.js](../../src/render/shadow-target.js) | `configureShadows` `ensureShadowTarget` |
| [sky-clouds.js](../../src/render/sky-clouds.js) | `cloudGLSL` `windOffsets` `texel` `cloudAlong` |
| [sky-cycle.js](../../src/render/sky-cycle.js) | `tilt` `skyCycle` |
| [sky-shader.js](../../src/render/sky-shader.js) | `skyFragment` |
| [slices.js](../../src/render/slices.js) | `finishNow` `runSlices` `stagedScene` `resume` `step` `prepare` |
| [terrain-cache.js](../../src/render/terrain-cache.js) | `terrainCache` `patch` `prefetch` `plan` `advance` `movePatch` `warm` |
| [terrain-data.js](../../src/render/terrain-data.js) | `side` `count` `grid` `terrainIndices` `terrainDetail` `normals` `coord` `terrainData` `edge` |
| [travel-jobs.js](../../src/render/travel-jobs.js) | `destinationWork` |
| [packed-bounds.js](../../src/render/packed-bounds.js) | `stageBounds` |
| [vertex-normals.js](../../src/render/vertex-normals.js) | `stageNormals` `accumulate` `normalize` |
| [view.js](../../src/render/view.js) | `observeImages` `dropMesh` `destroy` `flashLine` `staffTint` `createView` `drawWorld` `distantMage` `mageOptions` `stageArrivalActor` `updateActor` `discardActor` `clearActors` `openingTime` `assemble` `render` |
| [vista.js](../../src/render/vista.js) **GPU** | `panorama` `update` |
| [weather.js](../../src/render/weather.js) | `indoors` `orientKey` `atmosphere` |

### src/render/actors

| Source | Search inside |
| --- | --- |
| [actors.js](../../src/render/actors/actors.js) **GPU** | `patterns` `materials` `boneNames` `mageBones` `pendantBones` `hasPendants` `rigNames` `haloTexture` `flares` `haloMaterial` `dungeonColor` `createActor` `buildActor` `sample` `stripe` `animate` |
| [approach.js](../../src/render/actors/approach.js) | `lane` `approachingActor` `clear` |
| [armorer.js](../../src/render/actors/armorer.js) | `leather` `welt` `dark` `silver` `gold` `points` `tassets` `mantle` `flasks` `baldric` `shroud` `fittings` `strap` |
| [arrival-figure.js](../../src/render/actors/arrival-figure.js) | `shapes` `cloth` `material` `steel` `leather` `brass` `shape` `figureSamples` `arrivalFigure` `dressFigure` `part` |
| [avara-regalia.js](../../src/render/actors/avara-regalia.js) | `iron` `pearl` `enamel` `trace` `link` `bell` `visor` `gill` `fittings` |
| [beast-anatomy.js](../../src/render/actors/beast-anatomy.js) | `tuft` `throat` `hornCurve` |
| [bride.js](../../src/render/actors/bride.js) **GPU** | `tarnish` `portrait` `trident` `brideSuit` `brideVeil` `bridalMotion` `silver` `sleeve` |
| [casting-hand.js](../../src/render/actors/casting-hand.js) | `fingers` `castingJoints` `palmX` `zOf` `rigHand` `castingHand` `castPhrase` |
| [contact-shadow.js](../../src/render/actors/contact-shadow.js) | `spare` `boxFilter` `bakeShelter` `shelterSteps` `shadeSteps` `cell` `sample` |
| [cuirass.js](../../src/render/actors/cuirass.js) | `iron` `brass` `leather` `stitch` `path` `cuirass` `celestialPlate` `hauberk` |
| [dark-elf.js](../../src/render/actors/dark-elf.js) | `copper` `gold` `amber` `line` `elvenFeatures` `veil` `silver` `frost` `aqua` `shade` `sample` `tress` `elvenHair` |
| [deep-court.js](../../src/render/actors/deep-court.js) | `line` `iron` `bronze` `bone` `gloom` `magma` `courts` `prism` `horn` `mantle` `crown` `relic` `deepCourt` |
| [dermis.js](../../src/render/actors/dermis.js) | `field` `dermis` `stain` |
| [dwarven-groom.js](../../src/render/actors/dwarven-groom.js) | `dwarfHead` `copper` `edge` `garnet` `wire` `trace` `umber` `silver` `braid` `beard` `dwarfGroom` |
| [elder-preview.js](../../src/render/actors/elder-preview.js) | `elderPreview` |
| [expedition-cast.js](../../src/render/actors/expedition-cast.js) | `regional` `eirn` `orsava` `norrveil` `selka` `dhoram` `lethra` `avara` `mireth` `othrys` `frost` `hound` `sailor` `ordinary` `expeditionCast` |
| [eyes.js](../../src/render/actors/eyes.js) | `bell` `pupil` `glint` `soot` `axis` `center` `dome` `lidMargin` `mageEye` `townEye` `paintEyes` `paintBrow` |
| [features.js](../../src/render/actors/features.js) | `bell` `saturate` `shadow` `profile` `ring` `cheeks` `softTissue` `sculpt` `stageSculpt` |
| [field-harness.js](../../src/render/actors/field-harness.js) | `path` `bronze` `burnished` `dark` `steel` `edge` `iron` `hide` `umber` `horn` `armingSword` `fieldArms` `gorget` `cowl` `fieldCollar` `weatherSuit` |
| [foundry-regalia.js](../../src/render/actors/foundry-regalia.js) | `bronze` `gilt` `black` `recess` `trace` `bezel` `chain` `cantorFittings` `faceplate` `inaraFittings` |
| [guard.js](../../src/render/actors/guard.js) | `guard` |
| [hadrun.js](../../src/render/actors/hadrun.js) **GPU** | `starlight` `enamel` `echoes` `motion` `hadrun` |
| [heraldry.js](../../src/render/actors/heraldry.js) | `vestures` `masks` `gilt` `stone` `weave` `heraldry` `spokes` |
| [hunter.js](../../src/render/actors/hunter.js) | `leather` `wrap` `brass` `ivory` `sapwood` `bow` `archerPose` `aimBow` |
| [mage-court.js](../../src/render/actors/mage-court.js) | `woman` `man` `gilt` `oldGold` `crystal` `strand` `points` `lock` `flyaways` `coiffure` `beard` `plait` `adorn` `stageMageHead` `braid` |
| [mesh-buffer.js](../../src/render/actors/mesh-buffer.js) | `spare` `allocate` `MeshBuffer` `grow` |
| [mireth-regalia.js](../../src/render/actors/mireth-regalia.js) | `line` `iron` `shell` `enamel` `flesh` `frond` `roots` `orchardFittings` |
| [mirror-hound.js](../../src/render/actors/mirror-hound.js) | `basalt` `teal` `mirror` `braze` `teeth` `eye` `onyx` `mane` `trace` `body` `mirrorHound` |
| [northern-regalia.js](../../src/render/actors/northern-regalia.js) | `compass` `starMantle` `deathMask` `shoulderPelt` `northernSuit` `cantorMotion` `silver` `hollow` `cantor` |
| [othrys-regalia.js](../../src/render/actors/othrys-regalia.js) | `iron` `silver` `dark` `line` `socket` `crown` `starFittings` |
| [patch-index.js](../../src/render/actors/patch-index.js) | `OPEN` `RING` `LOFT` `OVAL` `DRAPE` `samples` `columns` `bands` `compactSkin` |
| [pattern-cache.js](../../src/render/actors/pattern-cache.js) | `patternCache` `set` `release` `display` `attach` |
| [people.js](../../src/render/actors/people.js) | `npcEyes` `leather` `tradeBeard` `coiffure` `headwear` `craftsman` `regalia` `silver` `attire` |
| [plating.js](../../src/render/actors/plating.js) | `leather` `charcoal` `sabaton` `lamellar` `neckWrap` `crownBand` `fitCrown` `villageStaff` `brooch` `vambrace` `shoulderDisc` `gauntlet` `forgeInlay` `warMantle` `marchingMage` `section` |
| [portrait.js](../../src/render/actors/portrait.js) | `dark` `bone` `glint` `umber` `face` `skull` `eyepatch` `specter` `helmDetail` |
| [quadruped.js](../../src/render/actors/quadruped.js) | `trot` `skins` `buildSkin` `sharedSkin` `quadruped` `animate` |
| [rift-regalia.js](../../src/render/actors/rift-regalia.js) | `riftMantles` `black` `branch` `bellkeeper` `thorns` `winter` `dresses` `riftRegalia` |
| [river-finish.js](../../src/render/actors/river-finish.js) **GPU** | `river` `riverLight` `riverFinish` `wetClothes` `eyeFilm` |
| [shipwreck-gear.js](../../src/render/actors/shipwreck-gear.js) | `line` `teal` `pewter` `bronze` `horn` `salt` `rope` `saltBlessing` `anchor` `coral` `salvage` `shipwreckGear` |
| [solar-regalia.js](../../src/render/actors/solar-regalia.js) | `midnight` `sundial` `sunMantle` `courtDress` `courtSleeve` `azraSuit` `manyFaced` `diadem` `sunSuit` `solarMotion` |
| [surface-detail.js](../../src/render/actors/surface-detail.js) **GPU** | `actorSkinBase` `finishShader` `materials` `relief` `bounce` |
| [under-court.js](../../src/render/actors/under-court.js) | `bone` `charcoal` `recess` `rim` `points` `underCourt` `maxilla` `ribbedHorn` `hornSection` `rigPendants` `mask` `sail` `polearm` `plateSleeve` `relicClasp` `abyssSuit` |
| [visages.js](../../src/render/actors/visages.js) | `ink` `moon` `copper` `pending` `prepareVisages` `uploadVisages` `attachVisages` `human` `elven` `dwarven` `skinCoordinates` `pigments` |
| [warbands.js](../../src/render/actors/warbands.js) | `path` `steel` `gilt` `dark` `hide` `ivory` `horn` `curl` `revenant` `hunter` `bevor` `ashKnight` `warband` `drownedFace` |

### src/render/motion

| Source | Search inside |
| --- | --- |
| [abyss-motion.js](../../src/render/motion/abyss-motion.js) | `abyssMotion` |
| [avara-motion.js](../../src/render/motion/avara-motion.js) | `stroke` `avaraMotion` `pendantMotion` |
| [choreography.js](../../src/render/motion/choreography.js) | `recovery` `handPose` `orientation` `aimPolearm` `aimHand` `castingMotion` `braceBow` `gather` `prepare` |
| [duel-motion.js](../../src/render/motion/duel-motion.js) | `pulse` `duelMotion` `cue` `sample` |
| [expression.js](../../src/render/motion/expression.js) | `syllables` `pulse` `articulation` `glance` `expression` |
| [film.js](../../src/render/motion/film.js) **GPU** | `film` `setup` `environment` |
| [foundry-motion.js](../../src/render/motion/foundry-motion.js) | `foundryMotion` |
| [joint-rotation.js](../../src/render/motion/joint-rotation.js) | `local` `setRelativeRotation` |
| [lunar-motion.js](../../src/render/motion/lunar-motion.js) | `pulse` `lunarMotion` |
| [mireth-motion.js](../../src/render/motion/mireth-motion.js) | `pulse` `mirethMotion` |
| [motion.js](../../src/render/motion/motion.js) | `drapery` `desired` `footfall` `reaction` `attackTrack` `cadence` `strideClock` `weightShift` `pinions` `footPlant` `castingForms` `schoolPose` `combatMotion` `stepLength` `combatFootwork` `shoulderGirdle` |
| [othrys-motion.js](../../src/render/motion/othrys-motion.js) | `pulse` `cues` `idle` `othrysMotion` |
| [paw-stance.js](../../src/render/motion/paw-stance.js) | `pawStance` |
| [pose-transition.js](../../src/render/motion/pose-transition.js) | `poseBlend` `poseTransition` `turnTowards` `begin` `finish` `advance` |
| [river-motion.js](../../src/render/motion/river-motion.js) | `bootClearance` `riverPose` `submersion` `drawCurrent` |

### src/render/spells

| Source | Search inside |
| --- | --- |
| [crystal.js](../../src/render/spells/crystal.js) | `pose` `crystal` `positions` `light` `glowMaterial` `shards` `stamp` |
| [duel-effects.js](../../src/render/spells/duel-effects.js) | `duelEffects` `duel` |
| [ritual-fx.js](../../src/render/spells/ritual-fx.js) | `shard` `clock` `ticks` `clockTint` `facets` `iceOpacity` `pose` `winterCrown` `clockHands` `ritualFX` |
| [sorcery.js](../../src/render/spells/sorcery.js) **GPU** | `filaments` `arc` `trunk` `branch` `fork` `lightning` `ribbon` `streams` `stream` `puff` `shockwave` `thread` `geometry` |
| [spell-effects.js](../../src/render/spells/spell-effects.js) | `coilGeometry` `styleMissile` `spellEffects` `vortex` `impact` `arcHit` `portal` |
| [spray.js](../../src/render/spells/spray.js) | `createSpray` `spray` |
| [weapon-trail.js](../../src/render/spells/weapon-trail.js) | `weaponTrail` |

### src/render/world

| Source | Search inside |
| --- | --- |
| [architecture.js](../../src/render/world/architecture.js) | `brazier` `buildGate` `roseWindow` `wardColors` `gallery` `catacombs` `buildInside` `retain` `arrange` `batches` `buildZone` `prepare` `visibleAt` `update` `selectPreview` `requested` |
| [boroughs.js](../../src/render/world/boroughs.js) | `palettes` `iron` `oak` `brass` `slate` `signs` `roofline` `market` `roadArch` `wardArt` |
| [breakable-art.js](../../src/render/world/breakable-art.js) | `iron` `brass` `dark` `oak` `scale` `ceramic` `clay` `vessel` `lifetime` `capacity` `breakableArt` `add` `batch` `hit` `tick` |
| [cascade.js](../../src/render/world/cascade.js) **GPU** | `currentStrength` `surfaceCurrent` `ribbonMaterial` `ribbons` `ledgeBlend` `ledgeCover` `waterfallMaterials` `prepareWaterfall` `slabNormals` `stratum` `cliffs` `sprayMaterial` `cataracts` `disturb` `update` |
| [cavern-batch.js](../../src/render/world/cavern-batch.js) | `batch` `reserve` `grow` `rows` `grid` `finish` |
| [city.js](../../src/render/world/city.js) | `frontage` `tenement` `doorSeal` `steeple` `cathedral` `observatory` `planetarium` `streetLine` `buildWard` `cityZones` `workingPose` `streetLife` `abandon` `tailor` `retire` `update` |
| [contact.js](../../src/render/world/contact.js) | `contactWeight` `boxContact` `contactFooting` |
| [discoveries.js](../../src/render/world/discoveries.js) | `gilt` `oak` `lamp` `landmark` `waymarks` `update` |
| [escarpment.js](../../src/render/world/escarpment.js) **GPU** | `sample` `ridge` `mountainBelt` `escarpment` |
| [fauna.js](../../src/render/world/fauna.js) **GPU** | `anatomy` `hart` `raven` `deerRuns` `rookPass` `rookFlights` `fauna` `joint` `add` `oval` `cord` `finish` `pose` |
| [fire.js](../../src/render/world/fire.js) **GPU** | `turbulence` `plane` `clock` `flameAt` `fireTime` |
| [fork-art.js](../../src/render/world/fork-art.js) | `oak` `iron` `gold` `rose` `pointer` `cart` `patrol` `cairn` `forkArt` `update` |
| [granite.js](../../src/render/world/granite.js) **GPU** | `granite` |
| [grotto.js](../../src/render/world/grotto.js) **GPU** | `cutaway` `stoneMaterial` `chamber` `createGrotto` `skylights` `mushroom` `animate` `waters` `spores` `pillar` `growth` `update` |
| [interiors.js](../../src/render/world/interiors.js) | `scarlet` `chandelier` `cathedral` `mechanism` `lunette` `observatory` `counter` `plinth` `armory` `taproom` `visions` `furnish` `furnishSteps` |
| [marches.js](../../src/render/world/marches.js) **GPU** | `layerSize` `indexFor` `roadBed` `fieldMaterial` `climates` `neighbourhood` `terrain` `escarpment` `gateMonument` `pineCrown` `scatter` `approachWall` `marchArt` `attribute` `refresh` `update` |
| [masonry.js](../../src/render/world/masonry.js) **GPU** | `triangle` `identity` `maxPlots` `stageMasonry` `privateResources` `pack` `coverAt` `cutout` `shelterHalo` `masonryKit` `facade` `sightline` `material` `footprint` `finish` |
| [necropolis.js](../../src/render/world/necropolis.js) | `iron` `gilt` `bone` `basalt` `palettes` `gallery` `coffin` `arch` `medallion` `royalTomb` `cryptArt` |
| [palace.js](../../src/render/world/palace.js) | `gilt` `gold` `iron` `oak` `slate` `ash` `cathedralTheme` `vault` `rose` `medallion` `boundaries` `gallery` `chambers` `undercroft` `palace` `palaceSteps` |
| [practice-art.js](../../src/render/world/practice-art.js) | `gold` `bronze` `slate` `practiceInlay` `band` |
| [ruin-sightlines.js](../../src/render/world/ruin-sightlines.js) **GPU** | `ruinVisibility` `stoneVisibility` `meshFade` `ruinSections` `coverRuins` |
| [skyline.js](../../src/render/world/skyline.js) | `gold` `bronze` `ink` `lanternTower` `upperKeep` `flyingButtresses` |
| [squall.js](../../src/render/world/squall.js) **GPU** | `full` `balanced` `desktopLow` `light` `minimal` `weatherEffects` `precipitation` `forkedLightning` `leader` |
| [tree-sightlines.js](../../src/render/world/tree-sightlines.js) **GPU** | `clearance` `treeVisibility` `rockVisibility` `transition` `instanceCover` `append` `finish` |
| [village.js](../../src/render/world/village.js) | `turn` `oak` `dark` `gold` `iron` `ochre` `cream` `lantern` `barrel` `house` `stall` `buildVillage` |
| [visibility.js](../../src/render/world/visibility.js) | `lightScenery` `instanceBatch` `detailRanges` `drums` `compactDrum` `sceneryFrustum` `buildingFrustum` `runBox` `stageRuns` `trim` `stageVisibility` `begin` `append` `commit` `anchor` `matches` `upload` |
| [wagon.js](../../src/render/world/wagon.js) | `createWagon` `bronze` `velvet` `driver` |
| [water-sky.js](../../src/render/world/water-sky.js) **GPU** | `reflectSky` `waterGLSL` |
| [waystones.js](../../src/render/world/waystones.js) | `waystones` `drum` |
| [wild-surface.js](../../src/render/world/wild-surface.js) | `requestSurface` `surfacePixels` |
| [wilds.js](../../src/render/world/wilds.js) **GPU** | `requestWildSurfaces` `surface` `plantAtlas` `drawPlants` `woodTube` `softShade` `wildMaterial` `createWilds` `wildsSteps` `bridge` `compact` `rockBatch` `shadow` `cellAt` `sightlines` `update` |

## World plans

30 files · [Back to matrix](visual-editing.md)

### src/world

| Source | Search inside |
| --- | --- |
| [arena.js](../../src/world/arena.js) | `ring` `arenaZone` `courts` `localCourt` `arenaAt` `inArena` |
| [boroughs.js](../../src/world/boroughs.js) | `lands` `first` `pitch` `districtBase` `districtSize` `districts` `districtAtX` `gateNear` `gateAtPoint` `localShop` `wardExit` `gateActions` `plans` `wardPlan` |
| [cave-floor.js](../../src/world/cave-floor.js) | `sections` `caveWidth` `insideCave` `formations` `caveRocks` `registerCaveRocks` |
| [caverns.js](../../src/world/caverns.js) | `FALLS` `CAVES` `elders` `caveAt` `fallAt` `caveMask` `registerCliffs` |
| [climate.js](../../src/world/climate.js) | `fronts` `FADE` `localFront` `skyNames` `bloodMoon` `weatherAmount` `snowLine` `borderWeather` `climate` |
| [discoveries.js](../../src/world/discoveries.js) | `shapes` `sites` `catalogue` `none` `discoveries` |
| [fallbanks.js](../../src/world/fallbanks.js) | `basins` `riverbed` `unobstructed` `caveTrail` |
| [frontier-roads.js](../../src/world/frontier-roads.js) | `settlements` `sites` `compass` `outerRoads` |
| [frontier.js](../../src/world/frontier.js) | `reaches` `farRoads` `frontierPosts` `biome` `reachName` `relief` |
| [geography.js](../../src/world/geography.js) | `roomShift` `FORMER_LIMIT` `LIMIT` `moveOldPosition` `formerGates` `migrateHero` `roads39` `roads40` `formerMarch` `migrateMarchPosition` `migrateMarchHero` `moved` `upgradeRoads` `upgradeMap` |
| [grove.js](../../src/world/grove.js) | `sectorSize` `trunkRadius` `graniteRadius` `stream` `grove` `cache` `blockers` `grid` `groundCover` |
| [houses.js](../../src/world/houses.js) | `cathedral` `observatory` `shop` `BUILDINGS` `insideHouse` `registerHouses` |
| [hunting.js](../../src/world/hunting.js) | `edge` `huntingGrounds` `approaches` `huntingTrails` `huntingGroundAt` `meadow` |
| [land.js](../../src/world/land.js) | `masonry` `actorRadius` `cell` `key` `loaded` `grid` `buildGrid` `registered` `registerDistrict` `addBlocker` `ensure` `obstacle` `walkable` `hitsWall` `clearShot` `add` |
| [march-gates.js](../../src/world/march-gates.js) | `marchGates` `marchActions` `piers` `roadSign` `marchDoor` `marchVillage` `marchShop` |
| [marches.js](../../src/world/marches.js) | `provinces` `monumentX` `marches` `marchAt` `borders` `frontiers` `roadGrades` `joinRoad` `shortestRoads` `marchPath` `itineraries` `overland` `featureKey` `marchFeatures` `scatter` `populate` |
| [market-life.js](../../src/world/market-life.js) | `hand` `workers` `route` `routes` `workerPosition` `sinWave` |
| [necropolis.js](../../src/world/necropolis.js) | `dimension` `compile` `necropolis` `clearance` `walkableCrypt` `adjacent` `cryptPath` `direct` `parent` `passage` |
| [palace-plan.js](../../src/world/palace-plan.js) | `mirror` `common` `palaceFloors` `cathedralFloors` `palacePillars` `palaceHeight` `insideFloor` `boundary` `palaceEdges` `cathedralEdges` `registerPalace` |
| [paths.js](../../src/world/paths.js) | `distance` `stride` `visited` `frontier` `searchSpace` `straight` `roads` `via` `forestRoute` `pathTo` `localPath` `followGuide` `walkGuide` |
| [places.js](../../src/world/places.js) | `VILLAGES` `CASTLES` `DUNGEONS` `INTERIORS` `firstMarch` `firstDistrict` `buildingAt` `regionAt` `WAYPOINTS` `interiorAt` `entrance` `throne` `bossPoint` `wingPoint` `atExit` `areaId` |
| [plan.js](../../src/world/plan.js) | `marketHouses` `gateSpan` `cityRoads` `cityClearance` `districtAt` `villageLamps` `gatePiers` `gateFires` `depthFloors` `depthEdges` `blueprint` `courtStandards` `registerBuildings` `rectangle` |
| [practice-sites.js](../../src/world/practice-sites.js) | `names` `sites` `practiceSite` |
| [ranges.js](../../src/world/ranges.js) | `tracks` `uplift` `beacons` `plinths` |
| [road-forks.js](../../src/world/road-forks.js) | `grids` `cell` `survey` `forkAt` `sign` `reach` |
| [road-patrols.js](../../src/world/road-patrols.js) | `routes` `cache` `centralLevels` `roadPatrols` |
| [stories.js](../../src/world/stories.js) | `speakers` `storyProps` `rubbings` `stories` `restoreStories` `storyMask` `storyProgress` `deliveriesFor` `storyTargets` `storyInteraction` `activeStory` `report` `validStoryAction` `storyAction` `storyKill` `storyVisit` |
| [streets.js](../../src/world/streets.js) | `walks` `circuit` `promenades` `wardWalker` `circuits` `streetPosition` `streetPeople` `passerby` |
| [terrain.js](../../src/world/terrain.js) | `SITES` `roads` `seg` `roadCells` `roadCell` `trail` `clear` `river` `height` `terrainHeight` `naturalHeight` |
| [vigil.js](../../src/world/vigil.js) | `roadsides` `troves` `hiddenDoors` `hiddenAt` `atTrove` `landing` `ambush` `trouble` `threatened` `raidLevel` `roadTarget` `caravan` `cartNear` `vigil` `defenseRun` `finishVigil` |

## Expeditions

157 files · [Back to matrix](visual-editing.md)

### src/expeditions

| Source | Search inside |
| --- | --- |
| [expedition-actions.js](../../src/expeditions/expedition-actions.js) | `commands` `register` `voyage` `handlers` `cue` `expeditionCommand` `crossing` |
| [expedition-art.js](../../src/expeditions/expedition-art.js) | `residents` `expeditionWaymarks` `expeditionArt` `build` `piece` |
| [expedition-book.js](../../src/expeditions/expedition-book.js) | `travelCard` `travelBook` `routeList` |
| [expedition-combat.js](../../src/expeditions/expedition-combat.js) | `bride` `encounters` `sun` `north` `river` `bells` `dials` `lines` `roots` `wheels` `expeditionBoss` |
| [expedition-state.js](../../src/expeditions/expedition-state.js) | `createExpeditions` `validExpeditions` `restoreExpeditions` `stage` `expeditionProgress` `expeditionBonuses` `emptyRuns` `resumeExpeditions` `expeditionRest` `expeditionSpeed` `tickExpeditions` |
| [expedition-ui.js](../../src/expeditions/expedition-ui.js) | `journeys` `all` `books` `journeyAt` `departureAt` `voyageCards` `voyageTarget` `chartChanged` |
| [expedition-warning.js](../../src/expeditions/expedition-warning.js) **GPU** | `warning` |
| [regions.js](../../src/expeditions/regions.js) | `rooms` `expeditions` `regionKeys` `first` `expeditionAt` |
| [sentries.js](../../src/expeditions/sentries.js) | `sentries` `wake` `populate` `tick` `valid` |
| [timed-ward.js](../../src/expeditions/timed-ward.js) | `recovery` `toll` `emptyFight` `timedWard` `hit` `restore` `duration` `advance` `begin` `awaken` `cueLabel` `command` `operate` `finish` `tick` `valid` |
| [ward-journey.js](../../src/expeditions/ward-journey.js) | `gates` `budgets` `distance` `wardJourney` `isWardGate` `pay` `cross` |

### src/expeditions/abyss

| Source | Search inside |
| --- | --- |
| [abyss-art.js](../../src/expeditions/abyss/abyss-art.js) **GPU** | `iron` `copper` `gilt` `bone` `rise` `paving` `underflow` `buildAbyss` `buildAbyssSteps` `arch` `medallion` |
| [abyss-film.js](../../src/expeditions/abyss/abyss-film.js) | `blend` `directBoss` `titleCard` |
| [abyss-plan.js](../../src/expeditions/abyss/abyss-plan.js) | `catalogue` `floors` `floorAt` `abyssHeight` `registerAbyss` |
| [abyss-ui.js](../../src/expeditions/abyss/abyss-ui.js) | `stairChoices` `floorRoutes` `floorDestination` `floorPlaces` `drawAbyss` |
| [abyss.js](../../src/expeditions/abyss/abyss.js) | `distance` `floorBoss` `guarding` `checkpoint` `descent` `floorTask` `floorPrompt` `populate` `enterFloor` `phaseHit` `floorVolley` `floorDefeat` `depthStats` `validAbyss` |

### src/expeditions/avara

| Source | Search inside |
| --- | --- |
| [avara-art.js](../../src/expeditions/avara/avara-art.js) | `roster` `exterior` `avaraArt` |
| [avara-cities.js](../../src/expeditions/avara/avara-cities.js) | `instrument` `sanctuary` `cities` |
| [avara-encounters.js](../../src/expeditions/avara/avara-encounters.js) | `rooms` `ward` `avaraCommand` `avaraVolley` |
| [avara-flight.js](../../src/expeditions/avara/avara-flight.js) | `flightZ` `boardKite` `advanceFlight` `validFlight` |
| [avara-guilds.js](../../src/expeditions/avara/avara-guilds.js) | `windowBay` `gable` `spire` `guildhall` `loomTower` `windmill` |
| [avara-halls.js](../../src/expeditions/avara/avara-halls.js) | `black` `bronze` `landing` `pillar` `controls` `cage` `rose` `deck` `vault` `mechanism` `hullMiniature` `halls` |
| [avara-map.js](../../src/expeditions/avara/avara-map.js) | `streamlines` `drawAvara` `names` `groups` `districts` `windPlaces` |
| [avara-obstacles.js](../../src/expeditions/avara/avara-obstacles.js) | `avaraWidth` `insideAvara` `avaraLots` `gates` `shelters` `wrecks` `avaraObstacles` `post` |
| [avara-plan.js](../../src/expeditions/avara/avara-plan.js) | `BASILICA` `avaraCenters` `avaraWidths` `avaraZone` `avaraRegion` `WIND_SECONDS` `RIDE_SECONDS` `windAt` `rideProgress` `airLift` `GAOL_LANE` `alarmBounds` |
| [avara-rigging.js](../../src/expeditions/avara/avara-rigging.js) | `rope` `rigging` |
| [avara-road.js](../../src/expeditions/avara/avara-road.js) | `hull` `wreck` `rest` `bridge` `causeway` `at` |
| [avara-sails.js](../../src/expeditions/avara/avara-sails.js) | `turquoise` `lantern` `pennants` `riders` |
| [avara-steppe.js](../../src/expeditions/avara/avara-steppe.js) **GPU** | `mesa` `columns` `steppeGeometry` `soil` `reedsMaterial` `reedsGeometry` `verge` `juniper` `copses` `steppe` |
| [avara-terrain.js](../../src/expeditions/avara/avara-terrain.js) | `ramp` `grade` `gorge` `settlement` `track` `prairie` `gaolY` `keelY` `avaraHeight` |
| [avara-ui.js](../../src/expeditions/avara/avara-ui.js) | `chapters` `goals` `cues` `gates` `stop` `chapter` `seconds` `windClock` `windTask` `windObjective` `windPrompt` `windSpeaker` `windBook` `windRoutes` `windSignature` `windUpdate` |
| [avara.css](../../src/expeditions/avara/avara.css) | `#panel` `.windStory` `.windLog` `.windKeys` |
| [avara.js](../../src/expeditions/avara/avara.js) | `journey` `guards` `wakeAvara` `createAvara` `avaraAction` `kiteFerry` `tie` `pluck` `drills` `practice` `visitAvara` `avaraDefeat` `tickAvara` `validAvara` |
| [reed-pier.js](../../src/expeditions/avara/reed-pier.js) | `reedPier` |

### src/expeditions/dhoram

| Source | Search inside |
| --- | --- |
| [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js) | `roster` `dhoramArt` |
| [dhoram-bridges.js](../../src/expeditions/dhoram/dhoram-bridges.js) | `trestle` `span` `bolt` `bridges` `fork` |
| [dhoram-cities.js](../../src/expeditions/dhoram/dhoram-cities.js) | `teal` `clay` `tops` `pennant` `palace` `block` `machinery` `cities` |
| [dhoram-encounters.js](../../src/expeditions/dhoram/dhoram-encounters.js) | `rooms` `ward` `dhoramCommand` `dhoramVolley` |
| [dhoram-gorge.js](../../src/expeditions/dhoram/dhoram-gorge.js) **GPU** | `shelfGeometry` `floor` `flutes` `gorge` `stack` |
| [dhoram-halls.js](../../src/expeditions/dhoram/dhoram-halls.js) | `alarmBounds` `gallery` `choirHall` `foundry` `hall` |
| [dhoram-map.js](../../src/expeditions/dhoram/dhoram-map.js) | `drawDhoram` `names` `ironPlaces` |
| [dhoram-obstacles.js](../../src/expeditions/dhoram/dhoram-obstacles.js) | `deckHalfWidth` `deckHalfLength` `dhoramWidth` `insideDhoram` `dhoramLots` `dhoramObstacles` `post` `portalArches` `cauldrons` `cityArches` `lamps` `lifts` `pipeRow` |
| [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | `DHORAM` `CHOIR` `CRUCIBLE` `dhoramCenters` `dhoramWidths` `dhoramZone` `cage` `bells` `dhoramRegion` `STORM_SECONDS` `stormSpans` `flashTimes` `stormAt` `exposed` |
| [dhoram-slag.js](../../src/expeditions/dhoram/dhoram-slag.js) **GPU** | `slag` `sheet` `compile` |
| [dhoram-terrain.js](../../src/expeditions/dhoram/dhoram-terrain.js) | `rise` `grade` `ridge` `dhoramHeight` |
| [dhoram-ui.js](../../src/expeditions/dhoram/dhoram-ui.js) | `chapters` `phaseCues` `chapter` `ironTask` `ironObjective` `ironPrompt` `ironSpeaker` `tuningFrame` `ironBook` `ironRoutes` `ironSignature` `ironUpdate` |
| [dhoram-works.js](../../src/expeditions/dhoram/dhoram-works.js) | `iron` `copper` `gold` `limestone` `basalt` `fire` `sky` `slate` `bell` `cog` `cable` `arch` `freightCage` |
| [dhoram.css](../../src/expeditions/dhoram/dhoram.css) | `#panel` `.ironStory` `.ironLog` |
| [dhoram.js](../../src/expeditions/dhoram/dhoram.js) | `journey` `createDhoram` `dhoramAction` `guards` `wakeDhoram` `freightCage` `pitches` `tune` `visitDhoram` `dhoramDefeat` `tickDhoram` `validDhoram` |
| [prism.js](../../src/expeditions/dhoram/prism.js) | `loadPrism` `stationOffset` `prismSource` `source` `prismMount` `prepare` |

### src/expeditions/eirn

| Source | Search inside |
| --- | --- |
| [eirn-art.js](../../src/expeditions/eirn/eirn-art.js) | `copper` `iron` `wood` `amber` `tide` `capstan` `logbook` `ropeCoil` `townFolk` `build` `eirnCoast` `piece` |
| [eirn-cathedral.js](../../src/expeditions/eirn/eirn-cathedral.js) **GPU** | `basalt` `chalk` `granite` `lead` `brass` `gold` `oxidized` `storm` `panes` `corner` `vault` `rose` `sanctuary` `bells` `flood` `cathedral` |
| [eirn-map.js](../../src/expeditions/eirn/eirn-map.js) | `drawCoast` `coastalPlaces` |
| [eirn-obstacles.js](../../src/expeditions/eirn/eirn-obstacles.js) | `cottages` `beacon` `hulks` `coastObstacles` |
| [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js) | `EIRN` `EIRN_RADIUS` `onEirn` `ports` `TIDE_SECONDS` `tideLevel` `risingTide` `laneAt` `inNave` `shoreWidth` `shoreHeight` `inShallows` `coastName` |
| [eirn-sea.js](../../src/expeditions/eirn/eirn-sea.js) **GPU** | `breakers` `shingle` `coastline` |
| [eirn-ui.js](../../src/expeditions/eirn/eirn-ui.js) | `tideText` `atStation` `coastalPrompt` `west` `eirnTask` `eirnObjective` `crossingButton` `stories` `logbook` `coastRoutes` `updateTide` |
| [eirn-vessels.js](../../src/expeditions/eirn/eirn-vessels.js) | `oak` `pitch` `brass` `hemp` `rope` `vessel` `fleet` `riverCutter` |
| [eirn-villages.js](../../src/expeditions/eirn/eirn-villages.js) | `cottage` `lighthouse` `portVillage` `outcrops` `timber` `mortar` `circle` `barrel` `market` |
| [eirn.css](../../src/expeditions/eirn/eirn.css) | `#panel` `.seaStory` `.ePortrait` `.eText` `.waveRow` `.waveMeter` |
| [eirn.js](../../src/expeditions/eirn/eirn.js) | `nearPort` `bellName` `createCoast` `sailors` `populate` `boarding` `portAction` `coastReward` `coastAction` `hitVessa` `clearNave` `endVessa` `tickCoast` `validCoast` |

### src/expeditions/lethra

| Source | Search inside |
| --- | --- |
| [kite-wharf.js](../../src/expeditions/lethra/kite-wharf.js) | `kiteWharf` |
| [lethra-art.js](../../src/expeditions/lethra/lethra-art.js) | `roster` `exterior` `lethraArt` |
| [lethra-cities.js](../../src/expeditions/lethra/lethra-cities.js) | `dome` `palace` `doorway` `quay` `market` `observatory` `cities` |
| [lethra-encounters.js](../../src/expeditions/lethra/lethra-encounters.js) | `rooms` `ward` `lethraCommand` `lethraVolley` |
| [lethra-halls.js](../../src/expeditions/lethra/lethra-halls.js) **GPU** | `alarmBounds` `petalAngle` `stairs` `foundation` `parallax` `crown` `abyss` `hall` `overhead` |
| [lethra-instruments.js](../../src/expeditions/lethra/lethra-instruments.js) | `stone` `ivory` `night` `slate` `gold` `bronze` `jade` `amber` `ice` `hoop` `armillary` `dial` `compass` `column` `arch` `skiffModel` |
| [lethra-lake.js](../../src/expeditions/lethra/lethra-lake.js) **GPU** | `surfaceGeometry` `shoreGeometry` `paving` `lake` `causeway` `cliffs` `mountainStone` `landscape` `reach` |
| [lethra-map.js](../../src/expeditions/lethra/lethra-map.js) | `ring` `orbit` `drawLethra` `names` `chapters` `lunarPlaces` |
| [lethra-obstacles.js](../../src/expeditions/lethra/lethra-obstacles.js) | `bridgeCenters` `stairGap` `lethraWidth` `insideLethra` `lethraLots` `lethraObstacles` `arches` `sentinels` `pools` `post` |
| [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js) | `LETHRA` `PARALLAX` `CROWN` `lethraCenters` `lethraWidths` `lethraZone` `skiff` `dials` `lethraRegion` `ECLIPSE_SECONDS` `eclipseAt` |
| [lethra-terrain.js](../../src/expeditions/lethra/lethra-terrain.js) | `ramp` `grade` `ridge` `stairY` `lethraHeight` |
| [lethra-ui.js](../../src/expeditions/lethra/lethra-ui.js) | `chapters` `chapter` `symbols` `seconds` `lunarTask` `lunarObjective` `lunarPrompt` `lunarSpeaker` `bearings` `instrument` `lunarBook` `skyClock` `lunarRoutes` `lunarSignature` `lunarUpdate` |
| [lethra.css](../../src/expeditions/lethra/lethra.css) | `#panel` `.lunarStory` `.lunarLog` `.lunarDial` |
| [lethra.js](../../src/expeditions/lethra/lethra.js) | `journey` `guards` `wakeLethra` `createLethra` `lethraAction` `iceSkiff` `chooseHour` `alignRing` `visitLethra` `lethraDefeat` `tickLethra` `validLethra` |

### src/expeditions/mireth

| Source | Search inside |
| --- | --- |
| [mireth-air.js](../../src/expeditions/mireth/mireth-air.js) | `mirethAir` |
| [mireth-art.js](../../src/expeditions/mireth/mireth-art.js) | `roster` `mirethArt` |
| [mireth-canals.js](../../src/expeditions/mireth/mireth-canals.js) **GPU** | `pool` `decking` `bridgePanels` `boards` `lilies` `number` `walk` `drowned` `cityPanels` `canals` `deck` |
| [mireth-cities.js](../../src/expeditions/mireth/mireth-cities.js) | `house` `gate` `shrine` `gondola` `ferries` `mechanism` `mill` `cities` |
| [mireth-cypress.js](../../src/expeditions/mireth/mireth-cypress.js) **GPU** | `offset` `tuftAtlas` `sprays` `buffer` `branch` `cypressGeometry` `wind` `woodlot` `submergedForest` `spray` `grove` |
| [mireth-encounters.js](../../src/expeditions/mireth/mireth-encounters.js) | `rooms` `ward` `mirethCommand` `markReflection` `sampleReflection` `followReflection` `mirethVolley` |
| [mireth-graft.js](../../src/expeditions/mireth/mireth-graft.js) | `scars` `graft` `lights` |
| [mireth-halls.js](../../src/expeditions/mireth/mireth-halls.js) **GPU** | `petal` `ice` `mirror` `rest` `chamber` `throne` `canopy` `motherTree` `reflectionTrail` `silverBranch` `current` `danger` `halls` `stem` |
| [mireth-lanterns.js](../../src/expeditions/mireth/mireth-lanterns.js) | `copper` `timber` `mint` `brass` `honey` `reed` `ink` `stone` `rose` `lantern` `needle` `ribs` |
| [mireth-map.js](../../src/expeditions/mireth/mireth-map.js) | `canopy` `drawMireth` `titles` `groups` `towns` `orchardPlaces` |
| [mireth-obstacles.js](../../src/expeditions/mireth/mireth-obstacles.js) | `crosslinks` `cityPiers` `mirethWidth` `cityCuts` `insideMireth` `mirethLots` `mirethObstacles` `post` `arches` `greatTrees` |
| [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | `MIRETH` `GROVE` `NURSERY` `mirethCenters` `mirethWidths` `mirethZone` `barge` `roots` `mirethRegion` `FOG_SECONDS` `fogAt` `rooted` `falsePool` `beds` `sheltered` |
| [mireth-terrain.js](../../src/expeditions/mireth/mireth-terrain.js) | `ramp` `grade` `spans` `crown` `causeway` `orchardBed` `mirethHeight` |
| [mireth-ui.js](../../src/expeditions/mireth/mireth-ui.js) | `chapters` `goals` `signals` `gates` `encounter` `stop` `seconds` `orchardClock` `orchardTask` `orchardPrompt` `orchardObjective` `orchardSpeaker` `orchardBook` `orchardRoutes` `orchardSignature` `orchardUpdate` |
| [mireth.css](../../src/expeditions/mireth/mireth.css) | `#panel` `.orchardStory` `.orchardLog` `.streetLights` |
| [mireth.js](../../src/expeditions/mireth/mireth.js) | `journey` `guards` `wakeMireth` `createMireth` `mirethAction` `reedBarge` `light` `graft` `drills` `practice` `visitMireth` `mirethDefeat` `tickMireth` `validTrail` `validMireth` |

### src/expeditions/norrveil

| Source | Search inside |
| --- | --- |
| [norrveil-abbey.js](../../src/expeditions/norrveil/norrveil-abbey.js) | `crimson` `pipes` `manual` `rose` `choir` `tiltedAbbey` |
| [norrveil-art.js](../../src/expeditions/norrveil/norrveil-art.js) **GPU** | `roster` `waymarks` `exterior` `hazard` `interior` `norrveilArt` |
| [norrveil-cities.js](../../src/expeditions/norrveil/norrveil-cities.js) | `floor` `lattice` `steeple` `roof` `hall` `strand` `icebreaker` `ports` `section` |
| [norrveil-encounters.js](../../src/expeditions/norrveil/norrveil-encounters.js) | `NORTH_DURATIONS` `openings` `encounter` `northLord` `inChoir` `emptyFight` `restoreNorthRun` `helpedNorth` `pausedNorth` `awakenNorth` `finishNorth` `impact` `tickPhase` `tickNorthFights` `northVolley` `validNorthFight` |
| [norrveil-firs.js](../../src/expeditions/norrveil/norrveil-firs.js) **GPU** | `spray` `spruce` `forest` `line` `triangle` `place` |
| [norrveil-fjord.js](../../src/expeditions/norrveil/norrveil-fjord.js) **GPU** | `floor` `snowfield` `mountains` `fjord` |
| [norrveil-ice.js](../../src/expeditions/norrveil/norrveil-ice.js) **GPU** | `glaze` `shard` |
| [norrveil-map.js](../../src/expeditions/norrveil/norrveil-map.js) | `drawNorth` `labels` `northPlaces` |
| [norrveil-masonry.js](../../src/expeditions/norrveil/norrveil-masonry.js) | `brass` `timber` `ink` `slate` `rime` `silver` `amber` `polar` `compass` `lightbox` `lancet` `doorway` |
| [norrveil-meridian.js](../../src/expeditions/norrveil/norrveil-meridian.js) **GPU** | `tide` `frozenSurface` `astrolabe` `channel` `lantern` `blackMeridian` `floe` |
| [norrveil-obstacles.js](../../src/expeditions/norrveil/norrveil-obstacles.js) | `fjordWidth` `fjordHeight` `abbeyWidth` `insideNorth` `northLots` `lamps` `hummocks` `firs` `northObstacles` |
| [norrveil-plan.js](../../src/expeditions/norrveil/norrveil-plan.js) | `NORTH` `ABBEY` `MERIDIAN` `northCenters` `northWidths` `northZone` `inNorth` `beacons` `northRegion` |
| [norrveil-sky.js](../../src/expeditions/norrveil/norrveil-sky.js) **GPU** | `nightSky` |
| [norrveil-ui.js](../../src/expeditions/norrveil/norrveil-ui.js) | `station` `chapters` `chapterFor` `laneName` `iceButton` `northPrompt` `bossTask` `northTask` `northObjective` `starSpeaker` `starBook` `starRoutes` `northPanelKey` |
| [norrveil.css](../../src/expeditions/norrveil/norrveil.css) | `#panel` `.northStory` `.northLog` |
| [norrveil.js](../../src/expeditions/norrveil/norrveil.js) | `distance` `atRidge` `nearBeacon` `northRest` `starSafe` `lampPoint` `createNorrveil` `northAction` `nearestStand` `releaseLantern` `playNote` `northReward` `visitNorth` `northDefeat` `tickNorrveil` `validNorrveil` |

### src/expeditions/orsava

| Source | Search inside |
| --- | --- |
| [orsava-art.js](../../src/expeditions/orsava/orsava-art.js) | `roster` `waymarks` `exterior` `orsavaArt` |
| [orsava-cities.js](../../src/expeditions/orsava/orsava-cities.js) | `teal` `russet` `madder` `amber` `house` `booth` `shade` `barge` `avenue` `viaduct` `cities` |
| [orsava-glass.js](../../src/expeditions/orsava/orsava-glass.js) **GPU** | `floor` `terraces` `needles` `sails` `glassRoad` |
| [orsava-map.js](../../src/expeditions/orsava/orsava-map.js) | `drawSun` `names` `sunPlaces` |
| [orsava-masonry.js](../../src/expeditions/orsava/orsava-masonry.js) | `minaret` `lantern` `copper` `bronze` `circle` |
| [orsava-obstacles.js](../../src/expeditions/orsava/orsava-obstacles.js) | `desertWidth` `desertHeight` `hallWidth` `insideSun` `market` `terraces` `stalls` `obelisks` `shards` `lot` `sunObstacles` `shadowRoute` |
| [orsava-plan.js](../../src/expeditions/orsava/orsava-plan.js) | `ORSAVA` `KILN` `COURT` `sunCenters` `sunWidths` `orsavaZone` `inOrsava` `stops` `sunRegion` |
| [orsava-temples.js](../../src/expeditions/orsava/orsava-temples.js) **GPU** | `ruby` `basalt` `halls` `orrery` `ray` `echoLane` `mirrors` `cage` `anchors` `temples` |
| [orsava-ui.js](../../src/expeditions/orsava/orsava-ui.js) | `station` `speakers` `bargeButton` `sunPrompt` `quest` `seconds` `sunTask` `sunObjective` `compassSpeaker` `compassBook` `compassRoutes` `sunPanelKey` |
| [orsava.css](../../src/expeditions/orsava/orsava.css) | `#panel` `.sunStory` `.sunPortrait` `.sunLog` |
| [orsava.js](../../src/expeditions/orsava/orsava.js) | `nearStop` `sunRest` `sunSpeed` `inArena` `sunLord` `guideSafe` `mirrorsAligned` `canHitSun` `sunHit` `contributed` `finish` `sunDefeat` `tickOrsava` `sunVolley` `triple` `validOrsava` |

### src/expeditions/othrys

| Source | Search inside |
| --- | --- |
| [connecting-ports.js](../../src/expeditions/othrys/connecting-ports.js) | `brass` `iron` `light` `full` `dial` `railway` `originalChart` |
| [othrys-art.js](../../src/expeditions/othrys/othrys-art.js) | `roster` `othrysArt` |
| [othrys-cities.js](../../src/expeditions/othrys/othrys-cities.js) | `dome` `bay` `townhouse` `portico` `arcade` `carriage` `scale` `furnishings` `cities` |
| [othrys-encounters.js](../../src/expeditions/othrys/othrys-encounters.js) | `rooms` `ward` `othrysCommand` `operate` `pressAim` `underRib` `othrysVolley` |
| [othrys-halls.js](../../src/expeditions/othrys/othrys-halls.js) | `purple` `nave` `controls` `forge` `hammer` `axisChamber` `pool` `chambers` |
| [othrys-highlands.js](../../src/expeditions/othrys/othrys-highlands.js) **GPU** | `highland` `cols` `escarpment` `chalkSurface` `oats` `highlands` |
| [othrys-instruments.js](../../src/expeditions/othrys/othrys-instruments.js) | `scale` `stars` `tracing` |
| [othrys-ironwork.js](../../src/expeditions/othrys/othrys-ironwork.js) | `brass` `iron` `bronze` `limestone` `slate` `tiles` `brick` `scarlet` `ice` `gold` `gear` `arch` `lamp` `inlay` |
| [othrys-map.js](../../src/expeditions/othrys/othrys-map.js) | `circle` `faultLines` `outside` `chamber` `drawOthrys` `titles` `districts` `ridgePlaces` |
| [othrys-obstacles.js](../../src/expeditions/othrys/othrys-obstacles.js) | `markets` `othrysWidth` `insideOthrys` `othrysLots` `othrysObstacles` `post` `gates` `galleries` |
| [othrys-plan.js](../../src/expeditions/othrys/othrys-plan.js) | `othrysCenters` `othrysWidths` `othrysZone` `stations` `othrysRegion` `STARFALL_SECONDS` `fallStart` `starfallAt` `sheltered` `shelves` `impactRadius` `stagger` `warningSeconds` `waveSeconds` `impactsAt` `landingsAt` |
| [othrys-starfall.js](../../src/expeditions/othrys/othrys-starfall.js) **GPU** | `satellite` `warningRing` `starfall` `drape` |
| [othrys-terrain.js](../../src/expeditions/othrys/othrys-terrain.js) | `ramp` `district` `ridge` `track` `chalk` `othrysHeight` |
| [othrys-ui.js](../../src/expeditions/othrys/othrys-ui.js) | `chapters` `goals` `signals` `gates` `encounter` `stop` `seconds` `ridgeClock` `ridgeTask` `ridgePrompt` `ridgeObjective` `ridgeSpeaker` `ridgeBook` `ridgeRoutes` `ridgeSignature` `ridgeUpdate` |
| [othrys.css](../../src/expeditions/othrys/othrys.css) | `#panel` `.ridgeStory` `.ridgeLog` `.starScale` |
| [othrys.js](../../src/expeditions/othrys/othrys.js) | `journey` `guards` `wakeOthrys` `createOthrys` `othrysAction` `cliffRailway` `weightOf` `balance` `trace` `drills` `practice` `visitOthrys` `othrysDefeat` `fallingStars` `tickOthrys` `validOthrys` |

### src/expeditions/rifts

| Source | Search inside |
| --- | --- |
| [rift-art.js](../../src/expeditions/rifts/rift-art.js) **GPU** | `masonry` `footprint` `createGate` `riftArt` `iceSpire` `riftEffects` `vortex` `tether` `update` |
| [rift-sites.js](../../src/expeditions/rifts/rift-sites.js) | `riftSites` |
| [rift-ui.js](../../src/expeditions/rifts/rift-ui.js) | `paths` `sigil` `lore` `danger` `distance` `cleared` `nearRift` `activeRift` `recommended` `approach` `availability` `actions` `riftPanel` `openCount` `updateRiftPanel` `riftHud` |
| [rift.css](../../src/expeditions/rifts/rift.css) | `#panel` `.riftPage` `.riftTabs` `.riftBanner` `.riftSteps` `.riftBrief` |
| [rifts.js](../../src/expeditions/rifts/rifts.js) | `RIFT_TOUCH` `RIFT_RANGE` `RIFT_COOLDOWN` `ASCENSION_LEVEL` `distance` `mayAscend` `riftLevel` `muster` `strike` `riftPayout` `settle` `skipRiftTime` `abandon` `tickRifts` `validRifts` `riftVolley` |

### src/expeditions/selka

| Source | Search inside |
| --- | --- |
| [selka-art.js](../../src/expeditions/selka/selka-art.js) | `roster` `selkaArt` |
| [selka-cities.js](../../src/expeditions/selka/selka-cities.js) | `sandstone` `emerald` `plaster` `pierArch` `viaduct` `riverCities` `timber` `copper` `summit` `facade` |
| [selka-encounters.js](../../src/expeditions/selka/selka-encounters.js) | `rooms` `ward` `selkaCommand` `selkaVolley` |
| [selka-gears.js](../../src/expeditions/selka/selka-gears.js) | `oak` `iron` `brass` `tarnish` `waterwheel` `winch` |
| [selka-halls.js](../../src/expeditions/selka/selka-halls.js) **GPU** | `bronze` `jade` `wall` `timber` `pale` `iron` `flame` `sap` `alarmBounds` `hazard` `boundary` `turbine` `cedarHall` `hall` |
| [selka-map.js](../../src/expeditions/selka/selka-map.js) | `drawSelka` `labels` `riverPlaces` |
| [selka-obstacles.js](../../src/expeditions/selka/selka-obstacles.js) | `selkaWidth` `insideSelka` `selkaLots` `selkaObstacles` `cedars` `surveyPoles` |
| [selka-plan.js](../../src/expeditions/selka/selka-plan.js) | `MILL` `ROOT` `selkaCenters` `selkaWidths` `selkaZone` `cutter` `reeds` `selkaRegion` `SURGE_SECONDS` `waterPhase` `waterLevel` `flooded` |
| [selka-roots.js](../../src/expeditions/selka/selka-roots.js) **GPU** | `cedarRoots` `branch` |
| [selka-terrain.js](../../src/expeditions/selka/selka-terrain.js) | `SELKA` `VALLEY_RADIUS` `ramp` `bankHeight` `selkaHeight` |
| [selka-ui.js](../../src/expeditions/selka/selka-ui.js) | `stations` `titles` `chapter` `cues` `water` `riverTask` `riverObjective` `stationAt` `riverPrompt` `records` `riverSpeaker` `riverBook` `gates` `riverRoutes` `riverSignature` `riverUpdate` |
| [selka-valley.js](../../src/expeditions/selka/selka-valley.js) **GPU** | `landscape` `material` `floor` `canopyGeometry` `woodland` `valley` `batch` |
| [selka-water.js](../../src/expeditions/selka/selka-water.js) **GPU** | `floodMesh` `waterMaterial` `ripples` `sprayCurtain` `fallsAt` `step` |
| [selka.css](../../src/expeditions/selka/selka.css) | `#panel` `.reedStory` `.reedLog` |
| [selka.js](../../src/expeditions/selka/selka.js) | `journey` `createSelka` `selkaAction` `packs` `guards` `wakeSelka` `riverCutter` `visitSelka` `selkaDefeat` `tickSelka` `validSelka` |

### src/expeditions/vaults

| Source | Search inside |
| --- | --- |
| [vault-signs.js](../../src/expeditions/vaults/vault-signs.js) | `vaultSigns` `seal` |
| [vault-ui.js](../../src/expeditions/vaults/vault-ui.js) | `name` `hint` `vaultJournal` `vaultRoutes` `vaultDestination` |
| [vaults.js](../../src/expeditions/vaults/vaults.js) | `vaults` `vaultAt` `restoreVows` `applyVows` `vaultBoss` `vaultTask` `vaultInteraction` `vaultXP` `vaultAction` `vaultDefeat` `vaultVolley` |

## Combat and clocks

28 files · [Back to matrix](visual-editing.md)

### src/core

| Source | Search inside |
| --- | --- |
| [almanac.js](../../src/core/almanac.js) | `elapsed` `solarHour` `worldDay` `rankEnemy` `fieldFighter` `fieldBolts` `packBolts` `guards` `huntPattern` `huntGuardKind` `localWarden` `dismissHunt` `serial` `freeFlank` `validHuntActor` `restoreHuntGuards` |
| [arena.js](../../src/core/arena.js) | `originals` `nextOffer` `copyArenaState` `endedThisStep` `dueling` `duelOpponent` `validDuelAction` `parryBolt` `counterPower` `distance` `modeAt` `available` `reserveStart` `endDuel` `tickDuel` `duelAction` |
| [ascent.js](../../src/core/ascent.js) | `MAX_LEVEL` `COMBAT_RATE` `XP_CURVE` `xpUntil` `oldCost` `restoreXP` `questXP` `talentCap` `milestones` `choices` `masteryAction` `rankTitle` `restoreMastery` `applyMastery` `masteryAvailable` `combatXP` |
| [attunement.js](../../src/core/attunement.js) | `weaves` `WEAVE_WINDOW` `pulse` `setAttunement` `weave` |
| [barter.js](../../src/core/barter.js) | `equipment` `emptyOffer` `isEmpty` `tradeBlock` `duplicate` `amount` `readOffer` `capacity` |
| [battle-grid.js](../../src/core/battle-grid.js) | `battleGrid` `stationaryTargets` `orderedEnemyPass` `mageNeighborhood` `candidates` `search` |
| [breakables.js](../../src/core/breakables.js) | `breakables` `REPAIR_SECONDS` `bins` `cell` `key` `place` `cemetery` `restoreBreakables` `repairBreakables` `smash` `shatterBolt` `shatterArea` |
| [disciplines.js](../../src/core/disciplines.js) | `rites` `riteOf` `schoolLevel` `unlocks` `fee` `signatureCost` `signatureTime` `schooling` `schoolStats` `isRite` `trainingAction` `trainingLock` `train` |
| [ground-loot.js](../../src/core/ground-loot.js) | `DROP_LIFETIME` `nextExpiry` `placeGroundDrop` `expireGroundDrops` |
| [grouped-loot.js](../../src/core/grouped-loot.js) | `lootTables` `groupRoll` `lootRank` `penaltyPoints` `hostRate` `lootRate` `ledgers` `leadingLevel` `saveDamage` `copyDamageExcept` `restoreDamage` `spoilSkill` `spoilChance` `spoilTarget` `extract` `restoreSpoil` |
| [hordes.js](../../src/core/hordes.js) | `formation` `laneOffset` `pursuit` `bearings` `distance2` `byGround` `marchBase` `catchments` `cellWidth` `catchment` `packAt` `packsFor` `homeFor` `fallenHunter` `validHordes` `tickHordes` |
| [leap.js](../../src/core/leap.js) | `peak` `jumpDelay` `flight` `liftAt` `airborne` `tickLeap` `boltHeight` `sweepContact` |
| [lineage.js](../../src/core/lineage.js) | `lineages` `lineageOf` `traits` `mageLook` `likeness` `commands` `appearanceChange` |
| [mage-profile.js](../../src/core/mage-profile.js) | `skull` `bell` `pairedRadius` `relief` |
| [market-rules.js](../../src/core/market-rules.js) | `MAX_PRICE` `STALL_SIZE` `LISTING_DAYS` `isGear` `integer` `itemInfo` `validLot` `stock` `marketBlock` `receiveBlock` |
| [open-combat.js](../../src/core/open-combat.js) | `noviceWard` `sheltered` `rivalId` `available` `canTarget` `recent` `trackAttack` `recentRival` `downedBy` `openDefeat` `killedBy` `guardRevival` |
| [pilgrimage.js](../../src/core/pilgrimage.js) | `springs` `shrines` `chapters` `chapterIndex` `pilgrimageXP` `boons` `restorePilgrimage` `near` `elderAt` `gateAt` `validPilgrimage` `nextStep` `localQuest` `riverInteraction` `pilgrimage` |
| [progress.js](../../src/core/progress.js) | `hints` `choices` `isPuzzleHint` `hasCharacterChoice` `recordCharacterChoice` `message` `questMessage` `puzzleHint` |
| [quests.js](../../src/core/quests.js) | `villagers` `shrines` `thrones` `restoreQuests` `villagerAt` `progress` `questLabel` `objective` `activeQuest` `report` `questAction` `questKill` `questVisit` |
| [raid-party.js](../../src/core/raid-party.js) | `bossReturn` `parties` `within` `raidHit` |
| [regional-hunts.js](../../src/core/regional-hunts.js) | `regionalSite` `regionalWindow` `epsilon` `levelAt` `regionalCurrent` `regionalLocal` `regionalReturn` `regionalSchedule` `release` `expireRegional` `winRegional` `tickRegional` `atFork` `restoreRegional` `validRegional` |
| [relics.js](../../src/core/relics.js) | `relicWeapons` `relicArmors` `relicCast` `shard` |
| [rewards.js](../../src/core/rewards.js) | `SCROLL_CAP` `scrolls` `maxRank` `training` `forging` `counts` `restoreRewards` `improvement` `rewardAction` `spireWarden` `rollLoot` |
| [rites.js](../../src/core/rites.js) | `distance` `circle` `point` `emit` `freeze` `signature` `pulseRite` |
| [siege.js](../../src/core/siege.js) | `invitation` `preparation` `defense` `aligned` `validWarAction` `clanLocked` `isFighter` `deploy` `resumeSiege` `canDeploy` `warAction` `siegeDamage` `endSiege` `elapse` `tickWar` `validWarSave` |
| [sim.js](../../src/core/sim.js) | `TALENTS` `spellFor` `WEAPONS` `stockItem` `actions` `passages` `validAction` `saveProjection` `saveWorld` `roomSaveView` `position` `validDrop` `numbers` `resumeHero` `legacyReinforcement` `loadWorld` |
| [spell-duration.js](../../src/core/spell-duration.js) | `seconds` `castDuration` |
| [tombs.js](../../src/core/tombs.js) | `tombs` `cleared` `recovery` `tombGuide` `breakSeal` `fallTomb` `tickTombs` `validTombs` |

## Interface

89 files · [Back to matrix](visual-editing.md)

### src entry point

| Source | Search inside |
| --- | --- |
| [main.js](../../src/main.js) | `townMap` `selected` `selectedRift` `cancelReconnect` `decorate` `moveFocus` `governor` `stageTravel` `titleLabel` `lastPrompt` `sendControls` `lastPoll` `pollControls` `arrivalTransient` `feedback` `coveredStep` `wasInMenu` `lastHudWorld` `preparing` |

### src/client

| Source | Search inside |
| --- | --- |
| [arena-ui.js](../../src/client/arena-ui.js) | `seconds` `nearby` `eligible` `allowed` `trackRivals` `rivalObjective` `openPanel` `duelObjective` `duelKey` `duelPanel` |
| [boroughs.js](../../src/client/boroughs.js) | `near` `gate` `band` `regionGates` `wardPoints` `wardGoal` `route` `gateRoutes` `wardRoutes` `wardChart` `rect` |
| [chart.js](../../src/client/chart.js) | `plateSize` `drawing` `preparing` `prepareChart` `grainRows` `makeChart` `caption` `cityDoors` `drawFloor` `caveMap` `cavePlaces` `waterfallPlaces` `destinations` `interiorDestinations` `drawArena` `drawMap` |
| [chronicle.css](../../src/client/chronicle.css) | `orbitTrace` `flyShard` `#sundial` `#huntCount` `#tracking` `#panel` `.huntArt` `.clockRow` |
| [chronicle.js](../../src/client/chronicle.js) | `hour` `remaining` `art` `control` `dial` `huntJournal` `updateJournal` `scrollCase` `passage` `trainingRow` `workshop` |
| [community.css](../../src/client/community.css) | `#veil` `#panel` `.gateArt` `.census` `.ready` `.presence` |
| [community.js](../../src/client/community.js) | `tab` `entry` `gateway` `mountGateway` `community` `status` `clear` `minimize` `write` `renderLog` `update` `receive` `panel` `paint` `line` |
| [controls.js](../../src/client/controls.js) | `hotkeys` `bindings` `pinchSpan` `wheelZoom` `controls` `forgetAim` `releaseGesture` `rotate` `update` `clearPad` `pollPad` `discardActions` `stopStick` `updateStick` `endPointer` |
| [credits.js](../../src/client/credits.js) | `showCredits` |
| [delivery-report.js](../../src/client/delivery-report.js) | `validMetric` `measured` `deliveryReport` `pause` `reset` `rendered` `receive` `snapshot` |
| [diagnostic-report.js](../../src/client/diagnostic-report.js) | `duration` `percentile` `diagnosticTiming` `snapshot` |
| [diagnostic-ui.js](../../src/client/diagnostic-ui.js) | `choice` `policy` `diagnosticPanel` `preview` `request` `available` `showProfile` `mountDiagnostics` `line` `update` `redraw` |
| [discoveries.css](../../src/client/discoveries.css) | `.discoveryBook` `#panel` |
| [discoveries.js](../../src/client/discoveries.js) | `achievements` `discoveryBook` `discoverNearby` `discoveryPoints` `discoveryRoutes` `discoveryJournal` `honours` |
| [districts.css](../../src/client/districts.css) | `.districtTabs` `#panel` `.townMap` `.wayRoute` `.streetTalk` `.streetPortrait` |
| [districts.js](../../src/client/districts.js) | `journalTabs` `mapTabs` `route` `layout` `nearTown` `cityPanel` `floorPanel` `destination` `streetPanel` |
| [echoes.css](../../src/client/echoes.css) | `.riverTales` `#panel` `.riverHint` `.riverRange` `.riverStep` `.rankLine` |
| [echoes.js](../../src/client/echoes.js) | `reward` `riverGoal` `btn` `walk` `travel` `cue` `elderJournal` `elderTalk` `riverside` `stats` `percentLabel` `xpLabel` `rankSummary` `ascentPanel` |
| [exchange.css](../../src/client/exchange.css) | `#panel` `#exchange` |
| [exchange.js](../../src/client/exchange.js) | `published` `receipt` `createExchange` `controls` `refresh` `receive` `roster` `editor` `status` |
| [expansion.css](../../src/client/expansion.css) | `rotateRune` `#coins` `#party` `#interact` `#actions` `#panel` `.workshop` |
| [expansion.js](../../src/client/expansion.js) | `itemTile` `localHint` `interaction` `locationPrompt` `objective` `equipment` `spellLabel` `market` `refreshBook` `spellDetail` `banner` `dominion` `expeditionGuide` |
| [first-steps.js](../../src/client/first-steps.js) | `lessons` `short` `firstSteps` `advance` |
| [fork-guide.js](../../src/client/fork-guide.js) | `forkPlace` `routes` `distance` `measure` `forkHint` `showFork` |
| [frame-report.js](../../src/client/frame-report.js) | `frameReport` `graphicsTiming` `afterMenuRender` `menuTiming` `frameHistory` `submitted` `percentile` `shader` `shaderReady` `transition` `snapshot` `advance` `addWork` `bounded` `history` |
| [gamepad.css](../../src/client/gamepad.css) | `#panel` `.padOptions` `.usingPad` |
| [gamepad.js](../../src/client/gamepad.js) | `spells` `shortcuts` `stick` `read` `padReader` `adjust` `navigate` `gamepad` `reset` `sample` `usePad` `poll` `settings` |
| [graphics-settings.js](../../src/client/graphics-settings.js) | `levels` `controls` `graphicsPreferences` `detailControls` `detailSummary` `mountDetailControls` |
| [grimoire.css](../../src/client/grimoire.css) | `#panel` `.studyMagic` `.orderTabs` `.study` `.regalia` `.schoolAction` |
| [grimoire.js](../../src/client/grimoire.js) | `marks` `crest` `schoolLink` `outdoorWaystone` `schoolChanged` `schoolAction` `studyContent` `academy` `signatureKey` `ultimateButton` |
| [hunting-guide.js](../../src/client/hunting-guide.js) | `rateText` `huntingTag` `huntingRoute` `huntingRules` `dwarfPrompt` |
| [language.js](../../src/client/language.js) | `languageSelect` `localizeShell` |
| [local-profile.js](../../src/client/local-profile.js) | `timings` `localProfile` `add` `percentile` `read` `pause` `stop` `reset` `start` `received` `frame` |
| [loot-label.js](../../src/client/loot-label.js) | `lootLabel` |
| [mage-choice.css](../../src/client/mage-choice.css) | `.likeness` `.portrait` `#panel` `.mageChoice` `.mirror` `.mirrorZoom` |
| [mage-choice.js](../../src/client/mage-choice.js) | `choices` `title` `mageChoice` `mountChoice` `mirrorLink` `mirrorPanel` `mountMirror` |
| [marches.js](../../src/client/marches.js) | `markers` `marchPoints` `practicePoint` `frontier` `outerPoints` `crossings` `borderPoints` `marchGoal` `byRoad` `regionalPoint` `patrolRoutes` `marchRoutes` `detail` `paintRegion` `marchChart` |
| [market-ui.js](../../src/client/market-ui.js) | `options` `remaining` `summary` `receipts` `createMarket` `sendAction` `preview` `detail` `choose` `status` `unavailable` `receive` |
| [market.css](../../src/client/market.css) | `#panel` `#market` `.marketNav` `.marketFilters` `.marketFields` `.marketTotal` |
| [menu-focus.js](../../src/client/menu-focus.js) | `controls` `reachable` `menuFocus` |
| [mobile-runtime.js](../../src/client/mobile-runtime.js) | `game` `shellVersion` `clientBuild` `qualities` `mobileDevice` `nativeBridge` `adaptiveGraphics` `renderScale` `send` `clearWindow` `interrupt` `reset` `lower` `sample` |
| [play-viewport.js](../../src/client/play-viewport.js) | `fitViewport` `surfacePoint` `playViewport` `sync` `schedule` `point` `keepGesture` |
| [prediction.js](../../src/client/prediction.js) | `precision` `straightSpeed` `settleTime` `blendPosition` `motionPrediction` `castPreview` `onlineInput` `clear` `sent` `position` `clock` `apply` `snapshot` |
| [presence.js](../../src/client/presence.js) | `whereabouts` `playerPresence` `visibleCompany` |
| [quest-ui.css](../../src/client/quest-ui.css) | `#panel` `.oathBook` `.oathPage` `.oathSpeaker` `.oathEntry` `.oathName` |
| [quest-ui.js](../../src/client/quest-ui.js) | `art` `entry` `village` `questJournal` |
| [recovery-ui.js](../../src/client/recovery-ui.js) | `recoveryPanel` `receipt` `mountRecovery` `busy` |
| [regional-guide.js](../../src/client/regional-guide.js) | `duration` `opening` `opponent` `headline` `gateTimes` `forkTimes` `gateLabel` `regionalApproach` `regionalReminder` `rally` `localTime` `walkLabel` `estimate` `regionalWalk` `regionalArrival` `retireForkWalk` `tombStatus` `tombNotice` `change` `updateRegionalJournal` `updateEncounterMap` |
| [roster.css](../../src/client/roster.css) | `#panel` `.rosterTitle` `.rosterList` `.rosterRow` |
| [roster.js](../../src/client/roster.js) | `row` `mountRoster` `portrait` `submit` `render` |
| [safety-ui.js](../../src/client/safety-ui.js) | `rules` `conduct` `options` `privacyPanel` `deletePanel` `reportPanel` `directAccount` `mountSafety` `deletionPending` `finish` |
| [scene-timing.js](../../src/client/scene-timing.js) | `bounded` `sceneTiming` `next` `watchShadows` `capture` `snapshot` |
| [story-ui.css](../../src/client/story-ui.css) | `#panel` `.cityTalk` `.cityBook` `.speakerPortrait` `.cityPage` `.cityTopic` |
| [story-ui.js](../../src/client/story-ui.js) | `signs` `sign` `reward` `status` `objectives` `journalEntry` `storyJournal` `dialogue` |
| [touch-layout.css](../../src/client/touch-layout.css) | `#hud` `#play` `#touchLayout` `.touchHeading` `.touchModes` `.touchPreview` |
| [touch-layout.js](../../src/client/touch-layout.js) | `layouts` `clustered` `preferences` `touchLayout` `apply` `settings` `mount` `render` `commit` |
| [travel-preview.js](../../src/client/travel-preview.js) | `travelTarget` `previewTravel` `bindTravelPreview` |
| [walk-planner.js](../../src/client/walk-planner.js) | `routeJob` `planWalk` `plan` `complete` |
| [war-ui.js](../../src/client/war-ui.js) | `btn` `timer` `side` `warPanel` `updateWar` |
| [world-jobs.js](../../src/client/world-jobs.js) | `openWorker` `worldJobs` `prepareOnDevice` `stop` `next` |
| [world-preparation.js](../../src/client/world-preparation.js) | `prepareWorldJob` |
| [world-worker.js](../../src/client/world-worker.js) | Imports or side effects, open the source |

### src/client/atlas

| Source | Search inside |
| --- | --- |
| [crossings.js](../../src/client/atlas/crossings.js) | `continents` |
| [far-shores.js](../../src/client/atlas/far-shores.js) | `bossAt` `city` `dungeon` `shores` `shoreStop` |
| [horizon-charts.js](../../src/client/atlas/horizon-charts.js) | `romans` `ivory` `hills` `pages` `hash` `grain` `inks` `relief` `peak` `rose` `paintSurvey` `surveyPage` |
| [horizon.css](../../src/client/atlas/horizon.css) | `#panel` `.seaLayout` `.seaPlate` `.seaBook` `.seaFoot` `.seaPaper` |
| [horizon.js](../../src/client/atlas/horizon.js) | `at` `crossing` `expedition` `horizonPanel` `position` `mountHorizon` `display` |
| [ink-marks.js](../../src/client/atlas/ink-marks.js) | `ink` `shade` `ochre` `stone` `light` `bone` `tile` `rust` `foot` `plates` `compiled` `inkMark` |
| [map-window.js](../../src/client/atlas/map-window.js) | `limit` `bounded` `aim` `magnify` |
| [new-horizons.js](../../src/client/atlas/new-horizons.js) | `fight` `freeze` `horizons` |
| [rehearsal.js](../../src/client/atlas/rehearsal.js) | `rehearsal` `next` `miss` |
| [sea-chart.js](../../src/client/atlas/sea-chart.js) | `charts` `vale` `fullCircle` `width` `height` `paper` `engrave` `paintSeas` `coast` |
| [shores-ui.js](../../src/client/atlas/shores-ui.js) | `selected` `numerals` `shorePage` `lessonMarkup` `parallax` `crown` `choir` `crucible` `bossPose` `mountLesson` `mountShores` `shorePanel` `update` `advance` `open` `browse` |
| [world-atlas.css](../../src/client/atlas/world-atlas.css) | `#panel` `.folioLayout` `.folioMap` `.folioPaper` `.folioTools` `.folioBeacon` |
| [world-atlas.js](../../src/client/atlas/world-atlas.js) | `lookup` `levels` `highlight` `destination` `folio` `mountAtlas` `clearSite` `move` `focus` `draw` |
| [world-plate.js](../../src/client/atlas/world-plate.js) | `mainlandScale` `insetZoom` `islands` `sailing` `channels` `approach` `passages` `paintWorld` `ridges` `rivers` `mountains` `groves` `seaFloor` `geography` `routes` `project` |
| [world-routes.js](../../src/client/atlas/world-routes.js) | `coasts` `books` `landFor` `lands` `outgoing` `links` `itinerary` `marineItinerary` |

### src/client/codex

| Source | Search inside |
| --- | --- |
| [field-codex.css](../../src/client/codex/field-codex.css) | `#panel` `.folio` `.studyArt` `.studyPrint` `.studyActor` `.studyTabs` |
| [field-codex.js](../../src/client/codex/field-codex.js) | `entries` `name` `attackStudy` `mageStudy` `motions` `myEntry` `profile` `codex` `mountCodex` `play` `select` |
| [study-controls.js](../../src/client/codex/study-controls.js) | `turnModel` |

### src/client/styles

| Source | Search inside |
| --- | --- |
| [arena.css](../../src/client/styles/arena.css) | `#panel` `#quest` `#leap` |
| [base.css](../../src/client/styles/base.css) | `rainfall` `turn` `#panel` `#home` `#play` `.cover` `.rain` `#hud` |
| [diagnostic.css](../../src/client/styles/diagnostic.css) | `#panel` `#diagnosticStatus` `#diagnosticSummary` `.performanceBars` `#localProfile` `#profileResults` |
| [frontiers.css](../../src/client/styles/frontiers.css) | `.oathArt` `#panel` `#battle` `#tracking` `#goal` `#quest` |
| [hud.css](../../src/client/styles/hud.css) | `pain` `show` `#play` `#realm` `#hud` `#labels` `#hurt` `.vignette` |
| [panels.css](../../src/client/styles/panels.css) | `#panel` `#launch` `#licenses` `#heading` `.joinRow` `.row` |
| [safety.css](../../src/client/styles/safety.css) | `#panel` `#privacyPolicy` `#chatLog` |
| [shores.css](../../src/client/styles/shores.css) | `.seaLayout` `.farAtlas` `.studySpells` `.seaKey` `#panel` `.farPages` |
