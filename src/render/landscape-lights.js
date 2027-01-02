import { ShaderChunk } from 'three'

// Keep the fixed light slots and Three's own falloff, shadow and material
// functions. Only guard the point-light loop. An upstream change that no
// longer matches these calls leaves the original include intact.
function guardedChunk() {
  const chunk = ShaderChunk.lights_fragment_begin
  const info = 'getPointLightInfo( pointLight, geometryPosition, directLight );'
  const direct = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
  const start = chunk.indexOf(info)
  const end = chunk.indexOf(direct, start)
  if (start < 0 || end < 0 || end > chunk.indexOf('#pragma unroll_loop_end', start)) return
  return chunk.slice(0, start) + 'if ( pointLight.color != vec3( 0.0 ) ) {\n' +
    chunk.slice(start, end) + 'if ( directLight.visible ) ' + direct + '\n}' +
    chunk.slice(end + direct.length)
}

let guarded
export function guardLandscapeLights(material, settings) {
  if (!settings?.mobile || !(settings.quality < 1)) return
  guarded ??= guardedChunk()
  if (!guarded) return
  const key = material.customProgramCacheKey() + '-local-lights'
  const compile = material.onBeforeCompile
  material.customProgramCacheKey = () => key
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', guarded)
  }
}
