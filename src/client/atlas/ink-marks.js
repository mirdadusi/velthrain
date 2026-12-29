// Original atlas engravings on a 48-unit square. Each plate is painted from
// back to front. Open lines use a zero fill, flat washes a zero stroke width.
const ink = '#2c1a11'
const shade = '#855530'
const ochre = '#ca9049'
const stone = '#eabc70'
const light = '#ffe4a0'
const bone = '#fff2ca'
const tile = '#b25432'
const rust = '#642e20'
const foot = ['M2 39Q14 34 39 36L46 39Q40 44 26 44Q12 44 2 39Z', '#2c1a1166', 0]

const plates = {
  town: [
    foot,
    // Steeple above three gables and a curved curtain wall.
    ['M22 14V3L35 6L23 9', tile, 1.8],
    ['M16 33V17H28V33', stone],
    ['M22 17H28V30H22Z', shade, 0],
    ['M13 18L22 7L31 18Z', tile],
    ['M22 9L24 17H29Z', rust, 0],
    ['M18 16L22 11M19 21V25M24 21V23', 0, 1.5, light],
    ['M6 32V22H15L20 30V36M27 33V23L34 16L42 25V35', light],
    ['M3 23L10 15L19 23ZM25 24L34 15L45 24Z', tile],
    ['M10 26V30M35 27V31M38 27V30', 0, 2],
    ['M11 37V29L18 22H26L33 29V38Z', stone],
    ['M8 30L17 21L26 30M17 21H27L35 30H25Z', tile],
    ['M21 23L26 28M25 23L30 28', 0, 1.1, rust],
    ['M4 28L8 29V32L13 33V30L17 31V34Q23 36 31 33V30L35 29V32L40 30V27L44 26V37Q25 47 4 37Z', ochre],
    ['M5 31V36Q11 39 18 39V36L10 34L8 32M41 32L34 35', light, 0],
    ['M18 41V32Q24 27 30 32V41M10 36V38M35 35V38', stone, 1.6],
    ['M21 42V36Q24 31 27 36V42Z', ink, 0],
  ],
  keep: [
    foot,
    ['M17 33V10H14V5H19V8H22V4H27V8H30V5H34V10H31V33Z', stone],
    ['M25 11H31V30H25Z', shade, 0],
    ['M17 12H31M21 15V20M26 15V20', 0, 2],
    ['M4 39L6 20H15L17 39M31 39L33 20H42L44 39', stone],
    ['M10 20H14L16 38H10ZM37 20H41L43 38H37Z', shade, 0],
    ['M2 21L10 6L18 21ZM30 21L37 6L46 21Z', tile],
    ['M10 9L11 20H16ZM37 9L39 20H44Z', rust, 0],
    ['M6 19L10 11M34 19L37 12', 0, 1.4, light],
    ['M5 24H15M8 27V31M33 24H42M35 27V31', 0, 1.8],
    ['M5 36L14 32V24H19V27H22V23H26V27H29V24H34V32L43 36V40H5Z', stone],
    ['M15 30H33M5 36L14 33V39H5ZM34 33L42 36V39H34Z', shade, 1.4],
    ['M19 40V36Q19 33 24 31Q29 33 29 36V40Z', ink, 0],
    ['M3 41H45L42 44H6Z', ochre, 1.8],
  ],
  tomb: [
    foot,
    // Paired obelisks framing a vaulted passage, cut deep in the stone.
    ['M3 37L5 20L8 16L11 21L13 37ZM35 37L37 20L40 16L43 20L45 37Z', ochre],
    ['M6 21L5 34M39 21L38 34', 0, 1.5, light],
    ['M8 37V22Q9 11 24 6Q39 11 40 22V37Z', stone],
    ['M24 8Q39 14 39 23V36H30V20Z', shade, 0],
    ['M14 37V25Q14 15 24 13Q34 15 34 25V37Z', ink],
    ['M17 35V25Q17 19 24 17', 0, 1.5, ochre],
    ['M8 25H14M8 31H14M34 25H40M34 31H40M10 17L15 20M38 17L33 20M14 12L19 16M34 12L29 16', 0, 1.5],
    ['M24 3L29 9L24 16L19 9Z', ochre, 1.9],
    ['M24 5L24 12L21 9Z', bone, 0],
    ['M8 36H40L45 42H3Z', stone],
    ['M13 39H35M20 36L16 42M28 36L32 42', 0, 1.3, shade],
    ['M24 21L22 28L24 27L26 28Z', light, 0],
  ],
  ship: [
    // The lee sail follows the windward curl. A narrow pennant marks the bow.
    ['M9 29L6 12M23 33V3M36 29L38 11M40 31L46 24', 0, 2.4],
    ['M23 3L35 6L23 9Z', tile, 1.6],
    ['M4 14L15 13Q19 21 15 28Q10 25 3 28Q8 21 4 14ZM36 13Q40 17 45 22L33 25Z', stone, 1.8],
    ['M12 11L31 9Q29 17 35 26Q25 23 11 28Q16 19 12 11Z', bone],
    ['M29 11Q28 19 33 24L15 26Q29 23 29 11Z', ochre, 0],
    ['M14 14L30 12M17 15L17 20M7 17L7 22M23 12V24', 0, 1.1, shade],
    ['M20 17L23 14L26 17L23 22Z', tile, 0],
    ['M3 29L12 31Q25 34 44 26L39 36Q30 41 13 40Z', shade],
    ['M7 31L13 34Q25 37 41 30', 0, 2, light],
    ['M12 35L15 39M34 34L32 38M38 32L36 36', 0, 1.3],
    ['M4 41Q9 38 14 41T24 41T34 41T44 41M9 45L15 44M27 45L37 44', 0, 1.7],
  ],
  spire: [
    foot,
    ['M20 26L21 14L24 2L27 14L28 26Z', ochre, 1.8],
    ['M3 40L5 32L10 29H38L43 32L45 40Z', stone],
    ['M7 40V18L12 5L17 18V40ZM31 40V18L36 5L41 18V40Z', stone],
    ['M6 19L12 5L18 19ZM30 19L36 5L42 19Z', tile, 1.8],
    ['M12 20H16V39H12ZM36 20H40V39H36Z', shade, 0],
    ['M10 22V27M34 22V27M7 30H15M32 30H40M10 33V37M38 33V37', 0, 1.6],
    ['M14 41V26L24 14L34 26V41Z', light],
    ['M13 27L24 13L35 27M17 27L24 19L31 27', 0, 1.9],
    ['M19 41V35Q20 31 24 29Q28 31 29 35V41Z', ink, 0],
    ['M24 21L27 25L24 29L21 25Z', tile, 1.4],
    ['M24 33V39M17 28V37M31 28V37', 0, 1.2, ochre],
    ['M5 41H43L45 44H3Z', ochre, 1.7],
  ],
  mine: [
    foot,
    ['M4 39L8 24L13 20L17 8L24 5L30 15L35 18L44 35V39Z', shade],
    ['M5 38L9 25L14 22L18 10L23 7L18 23L12 36Z', ochre, 0],
    ['M8 39L12 19H31V39Z', ink],
    ['M6 39L11 17H16L11 39ZM25 39L23 17H28L30 39Z', stone, 1.8],
    ['M7 15L31 14V20L7 21Z', stone, 1.8],
    ['M9 17H22M10 26L8 35', 0, 1.3, bone],
    ['M12 39L18 33H21L25 39M19 39L20 33', 0, 1.3, ochre],
    ['M45 30A11 11 0 1 1 23 30A11 11 0 1 1 45 30Z', ochre],
    ['M42 30A8 8 0 1 1 26 30A8 8 0 1 1 42 30Z', rust, 1.3],
    ['M34 22V38M26 30H42M28 24L40 36M28 36L40 24', 0, 1.8, light],
    ['M37 30A3 3 0 1 1 31 30A3 3 0 1 1 37 30Z', stone, 1.8],
  ],
  ruin: [
    foot,
    ['M4 39L10 34H39L45 40L39 43H9Z', shade],
    ['M10 37L11 11L19 10L18 37ZM22 32L23 13H31V20L29 19L26 24L24 22L23 32ZM34 38L33 20L37 24L40 21L42 38Z', stone],
    ['M16 12H18L17 35H15ZM38 25L39 24L41 36H38Z', shade, 0],
    ['M13 15L12 30M25 13V19M35 27L36 34', 0, 1.4, bone],
    ['M8 14V9H21V14ZM21 14V9H32V14Z', ochre, 1.6],
    ['M5 11L6 6L27 4L33 7L30 10Z', light],
    ['M11 8L24 7M14 18L17 21L14 24L18 26M38 30L41 33', 0, 1.4, shade],
    ['M7 38V34L20 33V38ZM32 39V35L43 36V40Z', ochre, 1.7],
    ['M14 42L19 36L17 34L26 26L33 32L30 35L31 37L23 43Z', stone],
    ['M19 36L28 29M22 39L29 33', 0, 1.4, shade],
  ],
}

// Keep the compiled paths across map pans. Lazy initialization allows tools
// that only inspect the atlas catalogue to run without a browser.
const compiled = new Map()
export function inkMark(ctx, kind, x, y, size) {
  if (!Object.hasOwn(plates, kind) || !(size > 0)) return
  let plate = compiled.get(kind)
  if (!plate) {
    plate = plates[kind].map(([d, fill, width = 2.25, stroke = ink]) =>
      ({ path: new Path2D(d), fill, width, stroke }))
    compiled.set(kind, plate)
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 48, size / 48)
  ctx.translate(-24, -24)
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.setLineDash([])
  for (const { path, fill, width, stroke } of plate) {
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(path)
    }
    if (width) {
      ctx.lineWidth = width
      ctx.strokeStyle = stroke
      ctx.stroke(path)
    }
  }
  ctx.restore()
}
