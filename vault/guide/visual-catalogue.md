---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Blender control catalogue

[Direct mesh, weight, curve and shader editing](direct-art.md) has its own scenes and review file. The numeric catalogue below remains the starting point for generator controls.

[Launch and review](blender-sync.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/visual-sync.md) · [Coverage and measurements](../evidence/visual-sync.md) · [Original editing matrix](visual-editing.md)

The local 0.44 panel has **272 numeric controls**. Use **Controls** to choose a group below. Read the current value in [the source record](../../src/render/visual-values.json). The [field definitions](../../tools/visual-ranges.json) supply the labels and bounds. Each row links to the code that uses it. Keep at most three decimals. Limits are initial authoring ranges. Check the combined result in the game before accepting. A slider at its limit can still clip through clothing or obscure a warning.

## Choose a study

| Subject | Count | What to check |
| --- | ---: | --- |
| Mage | 1 | Six form combinations, world or portrait detail, weapon and armour 0–7. Try Idle, Run, Talk, Jump, Hit, Fall and five spells |
| Combatants | 44 | Four base forms, eight encounter variants, six under-court models, six rank examples, eight cave looks, six dungeon outfits, three hunts and three rift mantles. Try Attack and Hit. These are costume studies, independent of actual spawn combinations |
| Residents | 42 | Six merchants and 36 named profiles. Try Talk. Some inherit their facial proportions from another resident in [people.js](../../src/render/actors/people.js). Age is a sculpting coefficient. Height and width scale the body and can affect framing |
| Wildlife | 4 | Stag, doe, white stag and raven. Review grazes, steps and wing tips |
| Vale interiors | 6 | Cathedral, observatory, inn, scriptorium, silk house and workshop. Compare moving mechanisms where available |
| Districts | 40 | Select by land and name. These studies isolate static batches from [districts](../../src/world/boroughs.js). See [world coverage](visual-worlds.md) for other rooms and outdoor generators |
| Other studies | 3 | Wagon and horse, lantern and barrel, waystone crystal. Check proportions and movement where available |

The [study menu](../../tools/visual-preview.mjs) selects the sample. It does not filter or restrict what a proposed shared value changes. The collar and twelve marks have a separate initial scene. In-game verification is essential for tiling, textures, lighting, regional scenery, effects and screen elements.

## Colours

Use [the colour procedure](blender-sync.md#change-a-colour). The local scan identified 3,082 candidate sites in 169 files, including the [solo and online menu captions](../../src/client/styles/base.css#L244). Read the current list with `node tools/visual-palette.mjs --catalog`. Eligible forms are six-digit JavaScript hex constants, quoted six-digit hex colours and CSS colour values in the selected renderer, expedition, chart and style files. The [scanner](../../tools/visual-palette.mjs) skips comments, selected expression contexts and nonmatching forms. It cannot infer every colour’s purpose. Verify the owning function, any shared uses and the rendered result. Values inside images, shader strings, runtime mixes, alpha, gradients generated from numbers, shared rules and unsupported UI files require their existing editing paths.

## Groups

[Meridian](#meridian) · [Dhoram](#dhoram) · [Masonry](#masonry) · [Spell recovery](#spell-recovery) · [Face and speech](#face-and-speech) · [Equipment](#equipment) · [Body and cloth](#body-and-cloth) · [Creatures](#creatures) · [Encounters](#encounters) · [Settlement](#settlement) · [Waystones](#waystones) · [Atmosphere](#atmosphere) · [Spell effects](#spell-effects) · [Regional scenery](#regional-scenery) · [Residents · height](#residents-height) · [Residents · width](#residents-width) · [Residents · age](#residents-age) · [Residents · jaw](#residents-jaw) · [Residents · brow](#residents-brow) · [Residents · nose](#residents-nose) · [Wild textures](#wild-textures)

## Meridian

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Inlay width (m) | `meridianInlayMetres` | 0.1 to 0.8 | [interiors.js](../../src/render/world/interiors.js) |
| Globe spin (rad/s) | `globeSpin` | -0.25 to 0.25 | [interiors.js](../../src/render/world/interiors.js) |
| Outer ring spin (rad/s) | `ringSpin` | 0.36 to 0.74 | [interiors.js](../../src/render/world/interiors.js) |
| Ring speed interval (rad/s) | `ringSpacing` | 0.035 to 0.069 | [interiors.js](../../src/render/world/interiors.js) |

## Dhoram

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Brass roughness | `prismBrassRoughness` | 0 to 1 | [prism-collar.py](../../tools/prism-collar.py) |

## Masonry

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Stone tiling | `stoneTiling` | 1 to 12 | [masonry.js](../../src/render/world/masonry.js) |
| Stone roughness | `stoneRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Wood tiling | `woodTiling` | 1 to 12 | [masonry.js](../../src/render/world/masonry.js) |
| Wood roughness | `woodRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Roof tiling | `roofTiling` | 1 to 12 | [masonry.js](../../src/render/world/masonry.js) |
| Roof roughness | `roofRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Plaster tiling | `plasterTiling` | 1 to 12 | [masonry.js](../../src/render/world/masonry.js) |
| Plaster roughness | `plasterRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Tile tiling | `tileTiling` | 1 to 12 | [masonry.js](../../src/render/world/masonry.js) |
| Tile roughness | `tileRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Cobble tiling | `cobbleTiling` | 1 to 12 | [masonry.js](../../src/render/world/masonry.js) |
| Cobble roughness | `cobbleRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Cloth roughness | `clothRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Banner roughness | `bannerRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Metal roughness | `metalRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |
| Metalness | `metalReflectance` | 0.05 to 0.95 | [masonry.js](../../src/render/world/masonry.js) |
| Dark roughness | `darkRoughness` | 0.1 to 1 | [masonry.js](../../src/render/world/masonry.js) |

## Spell recovery

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Bolt · Right (m) | `boltRight` | 0.016 to 0.055 | [choreography.js](../../src/render/motion/choreography.js) |
| Bolt · Lift (m) | `boltLift` | 0.01 to 0.035 | [choreography.js](../../src/render/motion/choreography.js) |
| Bolt · Forward (m) | `boltForward` | -0.066 to -0.02 | [choreography.js](../../src/render/motion/choreography.js) |
| Bolt · Roll (rad) | `boltRoll` | 0.034 to 0.115 | [choreography.js](../../src/render/motion/choreography.js) |
| Fireball · Right (m) | `fireballRight` | 0.033 to 0.112 | [choreography.js](../../src/render/motion/choreography.js) |
| Fireball · Lift (m) | `fireballLift` | -0.084 to -0.025 | [choreography.js](../../src/render/motion/choreography.js) |
| Fireball · Forward (m) | `fireballForward` | 0.016 to 0.053 | [choreography.js](../../src/render/motion/choreography.js) |
| Fireball · Roll (rad) | `fireballRoll` | 0.078 to 0.262 | [choreography.js](../../src/render/motion/choreography.js) |
| Frost · Right (m) | `frostRight` | 0.028 to 0.093 | [choreography.js](../../src/render/motion/choreography.js) |
| Frost · Lift (m) | `frostLift` | -0.112 to -0.033 | [choreography.js](../../src/render/motion/choreography.js) |
| Frost · Forward (m) | `frostForward` | -0.147 to -0.044 | [choreography.js](../../src/render/motion/choreography.js) |
| Frost · Roll (rad) | `frostRoll` | -0.236 to -0.07 | [choreography.js](../../src/render/motion/choreography.js) |
| Blink · Right (m) | `blinkRight` | 0.03 to 0.1 | [choreography.js](../../src/render/motion/choreography.js) |
| Blink · Lift (m) | `blinkLift` | 0.017 to 0.057 | [choreography.js](../../src/render/motion/choreography.js) |
| Blink · Forward (m) | `blinkForward` | -0.086 to -0.026 | [choreography.js](../../src/render/motion/choreography.js) |
| Blink · Roll (rad) | `blinkRoll` | 0.048 to 0.162 | [choreography.js](../../src/render/motion/choreography.js) |
| Tempest · Right (m) | `tempestRight` | 0.036 to 0.121 | [choreography.js](../../src/render/motion/choreography.js) |
| Tempest · Lift (m) | `tempestLift` | -0.055 to -0.016 | [choreography.js](../../src/render/motion/choreography.js) |
| Tempest · Forward (m) | `tempestForward` | 0.041 to 0.139 | [choreography.js](../../src/render/motion/choreography.js) |
| Tempest · Roll (rad) | `tempestRoll` | 0.059 to 0.2 | [choreography.js](../../src/render/motion/choreography.js) |

## Face and speech

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Syllable 1 · jaw opening | `syllable1` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 2 · jaw opening | `syllable2` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 3 · jaw opening | `syllable3` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 4 · jaw opening | `syllable4` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 5 · jaw opening | `syllable5` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 6 · jaw opening | `syllable6` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 7 · jaw opening | `syllable7` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 8 · jaw opening | `syllable8` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 9 · jaw opening | `syllable9` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 10 · jaw opening | `syllable10` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 11 · jaw opening | `syllable11` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 12 · jaw opening | `syllable12` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 13 · jaw opening | `syllable13` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 14 · jaw opening | `syllable14` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 15 · jaw opening | `syllable15` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Syllable 16 · jaw opening | `syllable16` | 0.1 to 0.9 | [expression.js](../../src/render/motion/expression.js) |
| Elf ear reach | `elfEarReach` | 0.256 to 0.286 | [dark-elf.js](../../src/render/actors/dark-elf.js) |
| Elder ear reach | `elderEarReach` | 0.248 to 0.26 | [dark-elf.js](../../src/render/actors/dark-elf.js) |
| Speaking nod | `speakingNod` | 0.02 to 0.09 | [expression.js](../../src/render/motion/expression.js) |
| Eyelid rest | `eyelidRest` | 0.105 to 0.138 | [expression.js](../../src/render/motion/expression.js) |

## Equipment

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Laurel sweep | `laurelSweep` | 0.1 to 0.18 | [cuirass.js](../../src/render/actors/cuirass.js) |
| Laurel narrow | `laurelNarrow` | 0.067 to 0.105 | [cuirass.js](../../src/render/actors/cuirass.js) |

## Body and cloth

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Hip breath | `hipBreath` | 0.002 to 0.01 | [actors.js](../../src/render/actors/actors.js) |
| Spine breath | `spineBreath` | 0.015 to 0.032 | [actors.js](../../src/render/actors/actors.js) |
| Idle sway | `idleSway` | 0.022 to 0.053 | [actors.js](../../src/render/actors/actors.js) |
| Gait sway | `gaitSway` | 0.016 to 0.033 | [actors.js](../../src/render/actors/actors.js) |
| Ghost hover | `ghostHover` | 0.04 to 0.13 | [actors.js](../../src/render/actors/actors.js) |
| Head breath | `headBreath` | 0.012 to 0.042 | [actors.js](../../src/render/actors/actors.js) |
| Head gait | `headGait` | 0.08 to 0.15 | [actors.js](../../src/render/actors/actors.js) |
| Death lean | `deathLean` | -1.63 to -1.55 | [actors.js](../../src/render/actors/actors.js) |
| Hit recoil | `hitRecoil` | 0.21 to 0.4 | [actors.js](../../src/render/actors/actors.js) |
| Jump arm | `jumpArm` | 0.34 to 0.66 | [actors.js](../../src/render/actors/actors.js) |
| Jump knee | `jumpKnee` | 0.95 to 1.21 | [actors.js](../../src/render/actors/actors.js) |
| Braid sway | `braidSway` | 1.22 to 1.95 | [actors.js](../../src/render/actors/actors.js) |

## Creatures

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Beast tail yaw | `beastTailYaw` | 0.3 to 0.6 | [quadruped.js](../../src/render/actors/quadruped.js) |
| Beast tail pitch | `beastTailPitch` | 0.12 to 0.27 | [quadruped.js](../../src/render/actors/quadruped.js) |
| Beast jaw | `beastJaw` | 0.51 to 0.82 | [quadruped.js](../../src/render/actors/quadruped.js) |
| Deer graze | `deerGraze` | 2.24 to 2.42 | [fauna.js](../../src/render/world/fauna.js) |
| Deer ears | `deerEars` | 0.12 to 0.45 | [fauna.js](../../src/render/world/fauna.js) |
| Deer tail | `deerTail` | 0.32 to 0.68 | [fauna.js](../../src/render/world/fauna.js) |
| Rook wing | `rookWing` | 0.65 to 1.02 | [fauna.js](../../src/render/world/fauna.js) |
| Rook wrist | `rookWrist` | 0.54 to 0.81 | [fauna.js](../../src/render/world/fauna.js) |
| Driver nod | `driverNod` | 0.02 to 0.07 | [wagon.js](../../src/render/world/wagon.js) |
| Wagon lamp | `wagonLamp` | 0.04 to 0.12 | [wagon.js](../../src/render/world/wagon.js) |

## Encounters

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Parry head | `parryHead` | 0.6 to 0.82 | [duel-motion.js](../../src/render/motion/duel-motion.js) |
| Avara lean | `avaraLean` | 0.34 to 0.44 | [avara-motion.js](../../src/render/motion/avara-motion.js) |
| Othrys pivot | `othrysPivot` | 0.43 to 0.55 | [othrys-motion.js](../../src/render/motion/othrys-motion.js) |
| Mireth turn | `mirethTurn` | 0.53 to 0.65 | [mireth-motion.js](../../src/render/motion/mireth-motion.js) |
| River jaw | `riverJaw` | 0.08 to 0.16 | [river-motion.js](../../src/render/motion/river-motion.js) |
| Lunar bow | `lunarBow` | 0.28 to 0.38 | [lunar-motion.js](../../src/render/motion/lunar-motion.js) |
| Foundry lean | `foundryLean` | 0.49 to 0.59 | [foundry-motion.js](../../src/render/motion/foundry-motion.js) |
| Abyss lift | `abyssLift` | 0.04 to 0.067 | [abyss-motion.js](../../src/render/motion/abyss-motion.js) |

## Settlement

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Lantern power | `lanternPower` | 10 to 22 | [village.js](../../src/render/world/village.js) |
| Lantern height | `lanternHeight` | 0.31 to 0.37 | [village.js](../../src/render/world/village.js) |
| Barrel hoop | `barrelHoop` | 0.035 to 0.065 | [village.js](../../src/render/world/village.js) |
| Waymark rise | `waymarkRise` | 0.54 to 0.79 | [discoveries.js](../../src/render/world/discoveries.js) |
| Star radius | `starRadius` | 1.3 to 2.1 | [discoveries.js](../../src/render/world/discoveries.js) |
| Star stroke | `starStroke` | 0.07 to 0.125 | [discoveries.js](../../src/render/world/discoveries.js) |
| Post thickness | `postThickness` | 0.22 to 0.29 | [fork-art.js](../../src/render/world/fork-art.js) |
| Pennant width | `pennantWidth` | 0.7 to 0.88 | [fork-art.js](../../src/render/world/fork-art.js) |
| Wall crown | `wallCrown` | 1.2 to 1.65 | [boroughs.js](../../src/render/world/boroughs.js) |

## Waystones

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Crystal radius | `crystalRadius` | 0.15 to 0.23 | [waystones.js](../../src/render/world/waystones.js) |
| Crystal glow | `crystalGlow` | 0.7 to 2.2 | [waystones.js](../../src/render/world/waystones.js) |
| Crystal spin | `crystalSpin` | 0.25 to 1.85 | [waystones.js](../../src/render/world/waystones.js) |
| Seal spin | `sealSpin` | -0.2 to 0.2 | [waystones.js](../../src/render/world/waystones.js) |
| Crystal pulse | `crystalPulse` | 0.05 to 0.25 | [waystones.js](../../src/render/world/waystones.js) |

## Atmosphere

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Flame width | `flameWidth` | 1.2 to 1.7 | [fire.js](../../src/render/world/fire.js) |
| Flame height | `flameHeight` | 1.9 to 2.45 | [fire.js](../../src/render/world/fire.js) |
| Torch flicker | `torchFlicker` | 0.04 to 0.16 | [realm.js](../../src/render/realm.js) |
| Sanctuary pulse | `sanctuaryPulse` | 0.04 to 0.14 | [realm.js](../../src/render/realm.js) |
| Moonlight | `moonlight` | 1 to 1.28 | [weather.js](../../src/render/weather.js) |
| Sunlight | `sunlight` | 2.32 to 2.88 | [weather.js](../../src/render/weather.js) |
| Indoor dust | `indoorDust` | 0.5 to 0.92 | [weather.js](../../src/render/weather.js) |
| Spray opacity | `sprayOpacity` | 0.25 to 0.73 | [cascade.js](../../src/render/world/cascade.js) |
| Granite relief | `graniteRelief` | 0.02 to 0.065 | [wilds.js](../../src/render/world/wilds.js) |

## Spell effects

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Vortex turns | `vortexTurns` | 0.66 to 1.45 | [spell-effects.js](../../src/render/spells/spell-effects.js) |
| Helix turns | `helixTurns` | 1.1 to 2 | [spell-effects.js](../../src/render/spells/spell-effects.js) |
| Vortex width | `vortexWidth` | 0.02 to 0.05 | [spell-effects.js](../../src/render/spells/spell-effects.js) |
| Helix width | `helixWidth` | 0.08 to 0.16 | [spell-effects.js](../../src/render/spells/spell-effects.js) |
| Trail spin | `trailSpin` | 2 to 6 | [spell-effects.js](../../src/render/spells/spell-effects.js) |

## Regional scenery

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Eirn ferry roll | `eirnFerryRoll` | 0.02 to 0.063 | [eirn-art.js](../../src/expeditions/eirn/eirn-art.js) |
| Orsava beacon spin | `orsavaBeaconSpin` | 0.72 to 2.2 | [orsava-art.js](../../src/expeditions/orsava/orsava-art.js) |
| Norrveil star spin | `norrveilStarSpin` | 0.72 to 2.25 | [norrveil-art.js](../../src/expeditions/norrveil/norrveil-art.js) |
| Selka boat heave | `selkaBoatHeave` | 0.04 to 0.12 | [selka-valley.js](../../src/expeditions/selka/selka-valley.js) |
| Dhoram wheel spin | `dhoramWheelSpin` | 0.15 to 0.38 | [dhoram-halls.js](../../src/expeditions/dhoram/dhoram-halls.js) |
| Lethra kite sway | `lethraKiteSway` | 0.03 to 0.085 | [kite-wharf.js](../../src/expeditions/lethra/kite-wharf.js) |
| Avara branch yaw | `avaraBranchYaw` | 0.14 to 0.32 | [reed-pier.js](../../src/expeditions/avara/reed-pier.js) |
| Othrys field drift | `othrysFieldDrift` | 0.8 to 1.5 | [othrys-starfall.js](../../src/expeditions/othrys/othrys-starfall.js) |
| Mireth pear spin | `mirethPearSpin` | 0.15 to 0.6 | [mireth-halls.js](../../src/expeditions/mireth/mireth-halls.js) |
| Abyss wheel spin | `abyssWheelSpin` | 0.05 to 0.2 | [abyss-art.js](../../src/expeditions/abyss/abyss-art.js) |

## Residents height

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| yrsa | `yrsaHeight` | 0.957 to 1.017 | [people.js](../../src/render/actors/people.js) |
| torven | `torvenHeight` | 0.764 to 0.824 | [people.js](../../src/render/actors/people.js) |
| elderTide | `elderTideHeight` | 0.947 to 1.007 | [people.js](../../src/render/actors/people.js) |
| elderCoal | `elderCoalHeight` | 1.007 to 1.067 | [people.js](../../src/render/actors/people.js) |
| sister | `sisterHeight` | 0.955 to 1.015 | [people.js](../../src/render/actors/people.js) |
| astronomer | `astronomerHeight` | 0.991 to 1.051 | [people.js](../../src/render/actors/people.js) |
| innkeeper | `innkeeperHeight` | 0.927 to 0.987 | [people.js](../../src/render/actors/people.js) |
| chronicler | `chroniclerHeight` | 0.973 to 1.033 | [people.js](../../src/render/actors/people.js) |
| weaver | `weaverHeight` | 0.933 to 0.993 | [people.js](../../src/render/actors/people.js) |
| armorer | `armorerHeight` | 1.009 to 1.069 | [people.js](../../src/render/actors/people.js) |
| linn | `linnHeight` | 0.98 to 1.04 | [people.js](../../src/render/actors/people.js) |
| maera | `maeraHeight` | 0.96 to 1.02 | [people.js](../../src/render/actors/people.js) |
| perrin | `perrinHeight` | 0.955 to 1.015 | [people.js](../../src/render/actors/people.js) |
| iven | `ivenHeight` | 0.949 to 1.009 | [people.js](../../src/render/actors/people.js) |
| nima | `nimaHeight` | 0.923 to 0.983 | [people.js](../../src/render/actors/people.js) |
| sada | `sadaHeight` | 0.872 to 0.932 | [people.js](../../src/render/actors/people.js) |
| merrit | `merritHeight` | 0.925 to 0.985 | [people.js](../../src/render/actors/people.js) |
| miren | `mirenHeight` | 0.92 to 0.98 | [people.js](../../src/render/actors/people.js) |
| hobb | `hobbHeight` | 0.975 to 1.035 | [people.js](../../src/render/actors/people.js) |
| nessa | `nessaHeight` | 0.956 to 1.016 | [people.js](../../src/render/actors/people.js) |
| fenric | `fenricHeight` | 1.026 to 1.086 | [people.js](../../src/render/actors/people.js) |
| elva | `elvaHeight` | 0.939 to 0.999 | [people.js](../../src/render/actors/people.js) |
| cael | `caelHeight` | 1.044 to 1.104 | [people.js](../../src/render/actors/people.js) |
| hester | `hesterHeight` | 0.926 to 0.986 | [people.js](../../src/render/actors/people.js) |
| dara | `daraHeight` | 0.98 to 1.04 | [people.js](../../src/render/actors/people.js) |
| jory | `joryHeight` | 0.99 to 1.05 | [people.js](../../src/render/actors/people.js) |
| alda | `aldaHeight` | 0.93 to 0.99 | [people.js](../../src/render/actors/people.js) |
| roth | `rothHeight` | 1.048 to 1.108 | [people.js](../../src/render/actors/people.js) |
| nial | `nialHeight` | 1.006 to 1.066 | [people.js](../../src/render/actors/people.js) |
| bess | `bessHeight` | 0.982 to 1.042 | [people.js](../../src/render/actors/people.js) |
| ulric | `ulricHeight` | 0.993 to 1.053 | [people.js](../../src/render/actors/people.js) |

## Residents width

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| yrsa | `yrsaWidth` | 0.917 to 1.007 | [people.js](../../src/render/actors/people.js) |
| torven | `torvenWidth` | 1.029 to 1.119 | [people.js](../../src/render/actors/people.js) |
| elderTide | `elderTideWidth` | 0.895 to 0.985 | [people.js](../../src/render/actors/people.js) |
| elderCoal | `elderCoalWidth` | 1.081 to 1.171 | [people.js](../../src/render/actors/people.js) |
| sister | `sisterWidth` | 0.86 to 0.95 | [people.js](../../src/render/actors/people.js) |
| astronomer | `astronomerWidth` | 0.925 to 1.015 | [people.js](../../src/render/actors/people.js) |
| innkeeper | `innkeeperWidth` | 1.055 to 1.145 | [people.js](../../src/render/actors/people.js) |
| chronicler | `chroniclerWidth` | 0.885 to 0.975 | [people.js](../../src/render/actors/people.js) |
| weaver | `weaverWidth` | 0.975 to 1.065 | [people.js](../../src/render/actors/people.js) |
| armorer | `armorerWidth` | 1.042 to 1.132 | [people.js](../../src/render/actors/people.js) |
| linn | `linnWidth` | 1.035 to 1.125 | [people.js](../../src/render/actors/people.js) |
| maera | `maeraWidth` | 0.895 to 0.985 | [people.js](../../src/render/actors/people.js) |
| perrin | `perrinWidth` | 0.945 to 1.035 | [people.js](../../src/render/actors/people.js) |
| iven | `ivenWidth` | 0.985 to 1.075 | [people.js](../../src/render/actors/people.js) |
| nima | `nimaWidth` | 0.875 to 0.965 | [people.js](../../src/render/actors/people.js) |
| sada | `sadaWidth` | 0.908 to 0.998 | [people.js](../../src/render/actors/people.js) |
| aven | `avenWidth` | 0.915 to 1.005 | [people.js](../../src/render/actors/people.js) |
| miren | `mirenWidth` | 0.905 to 0.995 | [people.js](../../src/render/actors/people.js) |
| hobb | `hobbWidth` | 1.065 to 1.155 | [people.js](../../src/render/actors/people.js) |
| nessa | `nessaWidth` | 0.975 to 1.065 | [people.js](../../src/render/actors/people.js) |
| fenric | `fenricWidth` | 1.035 to 1.125 | [people.js](../../src/render/actors/people.js) |
| elva | `elvaWidth` | 0.911 to 1.001 | [people.js](../../src/render/actors/people.js) |
| cael | `caelWidth` | 0.841 to 0.931 | [people.js](../../src/render/actors/people.js) |
| hester | `hesterWidth` | 1.07 to 1.16 | [people.js](../../src/render/actors/people.js) |
| dara | `daraWidth` | 0.909 to 0.999 | [people.js](../../src/render/actors/people.js) |
| jory | `joryWidth` | 0.95 to 1.04 | [people.js](../../src/render/actors/people.js) |
| alda | `aldaWidth` | 0.975 to 1.065 | [people.js](../../src/render/actors/people.js) |
| roth | `rothWidth` | 1.038 to 1.128 | [people.js](../../src/render/actors/people.js) |
| nial | `nialWidth` | 0.965 to 1.055 | [people.js](../../src/render/actors/people.js) |
| bess | `bessWidth` | 0.913 to 1.003 | [people.js](../../src/render/actors/people.js) |
| ulric | `ulricWidth` | 1 to 1.09 | [people.js](../../src/render/actors/people.js) |

## Residents age

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| yrsa | `yrsaAge` | 0.41 to 0.61 | [people.js](../../src/render/actors/people.js) |
| torven | `torvenAge` | 1.11 to 1.31 | [people.js](../../src/render/actors/people.js) |
| elderTide | `elderTideAge` | 1.01 to 1.21 | [people.js](../../src/render/actors/people.js) |
| elderCoal | `elderCoalAge` | 1.13 to 1.33 | [people.js](../../src/render/actors/people.js) |
| sister | `sisterAge` | 0.11 to 0.31 | [people.js](../../src/render/actors/people.js) |
| astronomer | `astronomerAge` | 0.86 to 1.06 | [people.js](../../src/render/actors/people.js) |
| innkeeper | `innkeeperAge` | 0.52 to 0.72 | [people.js](../../src/render/actors/people.js) |
| chronicler | `chroniclerAge` | 0.21 to 0.41 | [people.js](../../src/render/actors/people.js) |
| weaver | `weaverAge` | 0.67 to 0.87 | [people.js](../../src/render/actors/people.js) |
| armorer | `armorerAge` | 0.35 to 0.55 | [people.js](../../src/render/actors/people.js) |
| linn | `linnAge` | 1.06 to 1.26 | [people.js](../../src/render/actors/people.js) |
| maera | `maeraAge` | 0.53 to 0.73 | [people.js](../../src/render/actors/people.js) |
| perrin | `perrinAge` | 0.43 to 0.63 | [people.js](../../src/render/actors/people.js) |
| odo | `odoAge` | 0.68 to 0.88 | [people.js](../../src/render/actors/people.js) |
| iven | `ivenAge` | 0.42 to 0.62 | [people.js](../../src/render/actors/people.js) |
| nima | `nimaAge` | 0.23 to 0.43 | [people.js](../../src/render/actors/people.js) |
| sada | `sadaAge` | 0.89 to 1.09 | [people.js](../../src/render/actors/people.js) |
| aven | `avenAge` | 0.36 to 0.56 | [people.js](../../src/render/actors/people.js) |
| tess | `tessAge` | 0.33 to 0.53 | [people.js](../../src/render/actors/people.js) |
| merrit | `merritAge` | 0.06 to 0.26 | [people.js](../../src/render/actors/people.js) |
| ansel | `anselAge` | 0.59 to 0.79 | [people.js](../../src/render/actors/people.js) |
| fenn | `fennAge` | 0.26 to 0.46 | [people.js](../../src/render/actors/people.js) |
| miren | `mirenAge` | 0.21 to 0.41 | [people.js](../../src/render/actors/people.js) |
| hobb | `hobbAge` | 0.72 to 0.92 | [people.js](../../src/render/actors/people.js) |
| nessa | `nessaAge` | 0.44 to 0.64 | [people.js](../../src/render/actors/people.js) |
| fenric | `fenricAge` | 0.47 to 0.67 | [people.js](../../src/render/actors/people.js) |
| elva | `elvaAge` | 0.82 to 1.02 | [people.js](../../src/render/actors/people.js) |
| cael | `caelAge` | 0.72 to 0.92 | [people.js](../../src/render/actors/people.js) |
| hester | `hesterAge` | 0.56 to 0.76 | [people.js](../../src/render/actors/people.js) |
| dara | `daraAge` | 0.38 to 0.58 | [people.js](../../src/render/actors/people.js) |
| jory | `joryAge` | 0.26 to 0.46 | [people.js](../../src/render/actors/people.js) |
| alda | `aldaAge` | 0.41 to 0.61 | [people.js](../../src/render/actors/people.js) |
| roth | `rothAge` | 0.35 to 0.55 | [people.js](../../src/render/actors/people.js) |
| nial | `nialAge` | 0.8 to 1 | [people.js](../../src/render/actors/people.js) |
| bess | `bessAge` | 0.28 to 0.48 | [people.js](../../src/render/actors/people.js) |
| ulric | `ulricAge` | 0.66 to 0.86 | [people.js](../../src/render/actors/people.js) |

## Residents jaw

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| yrsa | `yrsaJaw` | 0.86 to 0.96 | [people.js](../../src/render/actors/people.js) |
| torven | `torvenJaw` | 1.11 to 1.21 | [people.js](../../src/render/actors/people.js) |
| elderTide | `elderTideJaw` | 0.896 to 0.996 | [people.js](../../src/render/actors/people.js) |
| elderCoal | `elderCoalJaw` | 1.077 to 1.177 | [people.js](../../src/render/actors/people.js) |
| sister | `sisterJaw` | 0.8 to 0.9 | [people.js](../../src/render/actors/people.js) |
| astronomer | `astronomerJaw` | 1.01 to 1.11 | [people.js](../../src/render/actors/people.js) |
| innkeeper | `innkeeperJaw` | 1.09 to 1.19 | [people.js](../../src/render/actors/people.js) |
| chronicler | `chroniclerJaw` | 0.83 to 0.93 | [people.js](../../src/render/actors/people.js) |
| weaver | `weaverJaw` | 0.9 to 1 | [people.js](../../src/render/actors/people.js) |
| armorer | `armorerJaw` | 1.08 to 1.18 | [people.js](../../src/render/actors/people.js) |
| maera | `maeraJaw` | 0.88 to 0.98 | [people.js](../../src/render/actors/people.js) |
| merrit | `merritJaw` | 0.87 to 0.97 | [people.js](../../src/render/actors/people.js) |
| ansel | `anselJaw` | 1.03 to 1.13 | [people.js](../../src/render/actors/people.js) |

## Residents brow

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| yrsa | `yrsaBrow` | 0.94 to 1.04 | [people.js](../../src/render/actors/people.js) |
| torven | `torvenBrow` | 1.13 to 1.23 | [people.js](../../src/render/actors/people.js) |
| elderTide | `elderTideBrow` | 0.98 to 1.08 | [people.js](../../src/render/actors/people.js) |
| elderCoal | `elderCoalBrow` | 1.13 to 1.23 | [people.js](../../src/render/actors/people.js) |
| sister | `sisterBrow` | 0.76 to 0.86 | [people.js](../../src/render/actors/people.js) |
| astronomer | `astronomerBrow` | 1.05 to 1.15 | [people.js](../../src/render/actors/people.js) |
| innkeeper | `innkeeperBrow` | 1.13 to 1.23 | [people.js](../../src/render/actors/people.js) |
| chronicler | `chroniclerBrow` | 0.88 to 0.98 | [people.js](../../src/render/actors/people.js) |
| weaver | `weaverBrow` | 0.86 to 0.96 | [people.js](../../src/render/actors/people.js) |
| armorer | `armorerBrow` | 1.25 to 1.35 | [people.js](../../src/render/actors/people.js) |
| linn | `linnBrow` | 1.13 to 1.23 | [people.js](../../src/render/actors/people.js) |
| tess | `tessBrow` | 0.99 to 1.09 | [people.js](../../src/render/actors/people.js) |
| ansel | `anselBrow` | 1.03 to 1.13 | [people.js](../../src/render/actors/people.js) |

## Residents nose

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| yrsa | `yrsaNose` | 0.86 to 0.96 | [people.js](../../src/render/actors/people.js) |
| torven | `torvenNose` | 1.07 to 1.17 | [people.js](../../src/render/actors/people.js) |
| elderTide | `elderTideNose` | 0.99 to 1.09 | [people.js](../../src/render/actors/people.js) |
| elderCoal | `elderCoalNose` | 1.15 to 1.25 | [people.js](../../src/render/actors/people.js) |
| sister | `sisterNose` | 0.89 to 0.99 | [people.js](../../src/render/actors/people.js) |
| astronomer | `astronomerNose` | 1.15 to 1.25 | [people.js](../../src/render/actors/people.js) |
| innkeeper | `innkeeperNose` | 1.03 to 1.13 | [people.js](../../src/render/actors/people.js) |
| chronicler | `chroniclerNose` | 0.87 to 0.97 | [people.js](../../src/render/actors/people.js) |
| weaver | `weaverNose` | 0.93 to 1.03 | [people.js](../../src/render/actors/people.js) |
| armorer | `armorerNose` | 1.1 to 1.2 | [people.js](../../src/render/actors/people.js) |
| fenn | `fennNose` | 0.87 to 0.97 | [people.js](../../src/render/actors/people.js) |

## Wild textures

| Control | Key | Range | Consumer |
| --- | --- | --- | --- |
| Bark grain contrast | `barkGrain` | 22 to 62 | [wilds.js](../../src/render/world/wilds.js) |
| Rock grain contrast | `rockGrain` | 25 to 70 | [wilds.js](../../src/render/world/wilds.js) |
| Lichen green | `lichenGreen` | 5 to 35 | [wilds.js](../../src/render/world/wilds.js) |
| Grass bend | `grassBend` | 0.25 to 0.55 | [wilds.js](../../src/render/world/wilds.js) |
| Grass highlight position | `grassHighlight` | 0.5 to 0.9 | [wilds.js](../../src/render/world/wilds.js) |
