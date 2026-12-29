// Local metres. Keep the ring's centre south of the western arrival pad.
// Use a fixed catalogue so labels, navigation and authority agree after reload.
const names = ['Lantern Court', 'Saltwind Circle', 'Vermilion Court', 'Rime Court',
  'The Reed Ring', 'Anvil Court', 'Quartz Circle', 'Kitegrass Court', 'Heron Circle', 'Chalk Court']
const sites = names.map(name => ({ x: -680, z: 60, radius: 17, name }))
export const practiceSite = room => {
  const site = sites[room.index]
  return { ...site, color: room.color }
}
