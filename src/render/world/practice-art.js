const { PI, sin, cos } = Math
const gold = 0xffd690, bronze = 0xb88245, slate = 0x29272b

// Lay the inlays side by side on the court's level paving. Each triangle
// joins an existing masonry batch, so there is no separate mesh or light.
export function practiceInlay(b, { x, z, radius, color }) {
  const point = (angle, distance, offset = 0) =>
    [x + sin(angle)*distance, 0.145, z + cos(angle)*distance + offset]

  function band(segments, inner, outer, offset, type, tint) {
    let a = point(0, inner, offset), d = point(0, outer, offset)
    for (let i=1; i<=segments; i++) {
      const angle = 2*PI*i/segments
      const next = point(angle, inner, offset), edge = point(angle, outer, offset)
      b.face(type, tint, [a, d, edge])
      b.face(type, tint, [a, edge, next])
      a = next
      d = edge
    }
  }

  // The gold stripe straddles the exact practice limit. Dark edges keep
  // the line legible on both light frost and dark, wet cobblestones.
  band(64, radius-.54, radius-.21, 0, 'dark', slate)
  band(64, radius-.21, radius+.21, 0, 'metal', gold)
  band(64, radius+.21, radius+.54, 0, 'dark', slate)

  const centre = point(0,0)
  for (let i=0; i<8; i++) {
    const a = i*PI/4
    // Provincial glass and bronze compass points frame the circle.
    const left = point(a-.035, radius+1), right = point(a+.035, radius+1)
    b.face('glow', color, [point(a,radius+.56), left, right])
    b.face('metal', bronze, [left, point(a,radius+1.95), right])
    b.face('metal', gold, [point(a,radius-1.86), point(a-.035,radius-.6), point(a+.035,radius-.6)])

    // A two-tone compass rose marks the midpoint between challengers.
    const tip = point(a, i%2 ? 1.8 : 3.1)
    b.face('metal', bronze, [centre, point(a-PI/8,.7), tip])
    b.face('metal', gold, [centre, tip, point(a+PI/8,.7)])
  }
  for (const offset of [-5.5, 5.5]) {
    band(20, .87, 1.09, offset, 'glow', color)
    band(20, 1.09, 1.33, offset, 'dark', slate)
  }
}
