// Local metres. Keep the four IDs stable across chart versions and languages.
// The marks never enter the encounter registry or the collision grid.
const shapes = ['tower','arch','well','beacon']
const sites = {
  vale: [[-3125,-2140],[3125,2140],[3125,-2140],[-3125,2140]],
  orsava: [[-3125,2140],[3125,2140],[-3125,-1620],[1475,60]],
  norrveil: [[-3125,-2140],[3125,-2140],[1475,-60],[3125,1660]],
  selka: [[-3125,-2140],[-3125,2140],[-3125,-860],[2625,-2140]],
  dhoram: [[3125,-2140],[3125,2140],[-3125,-1580],[-3125,1340]],
  lethra: [[3125,-2140],[3125,2140],[-1475,140],[3125,20]],
  avara: [[3125,1540],[-2525,2140],[-2575,-2140],[3125,-1580]],
  mireth: [[3125,2140],[3125,-2140],[-2575,2140],[-2575,-2140]],
}
const catalogue = Object.fromEntries(Object.entries(sites).map(([key,points]) =>
  [key,points.map(([x,z],index)=>({x,z,id:key+index,index,shape:shapes[index]}))]))
const none = []
export const discoveries = room => catalogue[room.key] ?? none
