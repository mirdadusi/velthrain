// Clockwise from the north. Keep the order stable. A frontier pack ID
// encodes its province, the village it serves and its fork along the road.
const settlements = {
  vale: ['Briarwatch','Millcross','Larkstead','Thornebridge','Hartwick','Fenlea','Oakrest','Foxden'],
  orsava: ['Saffron Well','Brickglass','Vermilion Ford','Ashspire','Sunvault','Claymere','Cinderwatch','Sandwake'],
  norrveil: ['Snowfall','Ivory Harbour','Driftwood Holt','Blue Tarn','Elkstead','Frosthaven','Icewind','Silverpine'],
  selka: ['Grey Heron','Mosswick','Nine Reeds','Fordwater','Sedge End','Duckmere','Barley Lock','Hazelbrook'],
  dhoram: ['High Foundry','Rookstone','Coalbridge','Anvilwick','Ember Vale','Brassgate','Old Bell','Cragford'],
  lethra: ['Pale Spire','Starglen','Moonrise','Quartz Hollow','Nightfall','Glasspool','Duskbridge','Bright Scar'],
  avara: ['Eagle Nest','Westwind','Saddleford','Hayfield','Lark Hill','Red Kite','Goldmead','Stormbreak'],
  mireth: ['Sallowfen','Heronwake','Greenwater','Old Cypress','Moss Gate','Reedwatch','Drowned Oak','Watermill'],
}
const sites = {
  vale: ['Barrows','Thornwood','Pasture'], orsava: ['Kilns','Dunes','Gulch'],
  norrveil: ['Icefields','Moraine','Pines'], selka: ['Marsh','Backwater','Weir'],
  dhoram: ['Mines','Ravine','Slag Heaps'], lethra: ['Mirror Pools','Silver Vein','Spire'],
  avara: ['Downs','Grasslands','Ridge'], mireth: ['Bog','Roots','Thicket'],
}
const compass = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]

// The original survey ends before this point. Use a separate random
// sequence so the old street corners and spawn coordinates never move.
export function outerRoads(room, borders, gates, highway, villages) {
  const { index, key } = room
  let seed = 126731+index*701
  const vary = n => Math.round(n * (2*((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-1))
  const outposts = [], hunts = [], circuit = [], extensions = []

  if (!room.island) {
    for (const [i,[dx,dz]] of compass.entries()) {
      outposts.push({ x:dx*(2190+vary(145)), z:dz*(1490+vary(110)), name:settlements[key][i],
        stock:(index+i)%2, stallX:6 })
    }
    for (const [i,a] of outposts.entries()) {
      const b = outposts[(i+1)%8]
      const dx = Math.abs(b.x-a.x)>1000 ? Math.sign(b.x-a.x) : 0
      const dz = dx ? 0 : Math.sign(b.z-a.z)
      const road = [a, { x:a.x+dx*65, z:a.z+dz*65 }]
      for (let j=0;j<3;j++) {
        const t = 0.245*(j+1) + vary(25)/1000, bend = vary(112)
        const fork = {x:Math.round(a.x+(b.x-a.x)*t-dz*bend),z:Math.round(a.z+(b.z-a.z)*t+dx*bend)}
        road.push(fork)
        const away = (j===1 ? 1 : -1)*(380+vary(78)), along = vary(110)
        const camp = { x:fork.x-dz*away+dx*along,z:fork.z+dx*away+dz*along,
          name:a.name+' '+sites[key][j], outpost:i, minLevel:1+10*index+(i<4 ? 5 : 0) }
        hunts.push(camp)
        circuit.push([fork,{x:Math.round((fork.x+camp.x)/2)+dx*vary(70),
          z:Math.round((fork.z+camp.z)/2)+dz*vary(70)},camp])
      }
      road.push({x:b.x-dx*65,z:b.z-dz*65},b)
      circuit.push(road)
    }
  }
  // Each spoke starts at a real junction. Continue onto the shared line
  // when there is a pass, or end at the last village on a closed coast.
  for (const i of [0,2,4,6]) {
    const [dx,dz] = compass[i]
    const edge = borders.findIndex(f=>f.dx===dx && f.dz===dz)
    if (room.island && edge<0) continue
    const road = dx ? [gates[Number(dx>0)]] :
      [highway[9],{x:89,z:villages[1].z},{x:76,z:dz*220},{x:0,z:dz*305}]
    if (!room.island) {
      // Keep approaches clear before the bends and at the village stall.
      const bend = vary(105)
      road.push({x:dx*1120,z:dz*660},
        {x:dx*1530+dz*bend,z:dz*1020+dx*bend},
        {x:outposts[i].x-80*dx,z:outposts[i].z-80*dz},outposts[i])
    }
    if (edge<0) circuit.push(road)
    else {
      const {x,z} = borders[edge]
      if (!room.island) {
        const bend = vary(78)
        road.push({x:outposts[i].x+80*dx,z:outposts[i].z+80*dz},
          {x:dx*2690+dz*bend,z:dz*1870+dx*bend},{x:x-dx*190,z:z-dz*190})
      }
      road.push({x,z})
      extensions[edge]=road
    }
  }
  return {outposts,hunts,extensions,circuit}
}
